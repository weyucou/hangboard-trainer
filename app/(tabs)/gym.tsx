// Gym tab — record a boulder attempt, then capture its metadata.
//
// Flow: permission gating (camera + microphone) → camera record view (start/stop,
// front/back toggle, elapsed timer) → metadata form (gym, grade, send/attempt).
// Save moves the clip into the document directory via the attemptStore; Discard
// deletes the temp clip and persists nothing. Requires a dev build — expo-camera's
// config plugin adds the native camera/mic permissions (not runnable in Expo Go).

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  TextInput,
  Alert,
  Linking,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import {
  CameraView,
  CameraType,
  useCameraPermissions,
  useMicrophonePermissions,
} from 'expo-camera';
import { useAttemptStore, AttemptResult } from '../../src/store/attemptStore';
import { deleteVideoFile } from '../../src/services/videoStorage';
import { useSettingsStore } from '../../src/store/settingsStore';
import { getStrings } from '../../src/i18n/strings';
import {
  formatElapsed,
  isAttemptFormValid,
  buildAttemptInput,
  PendingRecording,
} from '../../src/gym/attemptForm';

const TIMER_INTERVAL_MS = 200;

export default function GymScreen() {
  const { language } = useSettingsStore();
  const s = getStrings(language);
  const addAttempt = useAttemptStore((state) => state.addAttempt);

  const [cameraPerm, requestCameraPerm] = useCameraPermissions();
  const [micPerm, requestMicPerm] = useMicrophonePermissions();

  const cameraRef = useRef<CameraView>(null);
  const [facing, setFacing] = useState<CameraType>('back');
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  const startRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // The just-recorded clip awaiting metadata. Non-null ⇒ show the form.
  const [pending, setPending] = useState<PendingRecording | null>(null);
  const [gymName, setGymName] = useState('');
  const [grade, setGrade] = useState('');
  const [result, setResult] = useState<AttemptResult>('send');
  const [isSaving, setIsSaving] = useState(false);

  const stopTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => () => stopTimer(), [stopTimer]);

  const resetForm = useCallback(() => {
    setPending(null);
    setGymName('');
    setGrade('');
    setResult('send');
    setIsSaving(false);
    setElapsedMs(0);
  }, []);

  const handleRequestPermissions = useCallback(async () => {
    if (!cameraPerm?.granted) await requestCameraPerm();
    if (!micPerm?.granted) await requestMicPerm();
  }, [cameraPerm, micPerm, requestCameraPerm, requestMicPerm]);

  const handleToggleFacing = useCallback(() => {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  }, []);

  const handleRecord = useCallback(async () => {
    const camera = cameraRef.current;
    if (!camera || isRecording) return;
    setIsRecording(true);
    setElapsedMs(0);
    startRef.current = Date.now();
    intervalRef.current = setInterval(() => {
      setElapsedMs(Date.now() - startRef.current);
    }, TIMER_INTERVAL_MS);
    try {
      // Resolves once stopRecording() is called (or a max limit is hit).
      const video = await camera.recordAsync();
      stopTimer();
      setIsRecording(false);
      if (video?.uri) {
        const durationSec = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
        // Camera unmounts while the form shows; require a fresh onCameraReady
        // before the record button re-enables when we return to the record view.
        setIsCameraReady(false);
        setPending({ tempUri: video.uri, durationSec });
      }
    } catch {
      // Recording failed to start/finish — return to idle so the user can retry.
      stopTimer();
      setIsRecording(false);
    }
  }, [isRecording, stopTimer]);

  const handleStop = useCallback(() => {
    cameraRef.current?.stopRecording();
  }, []);

  const handleSave = useCallback(async () => {
    if (!pending || isSaving) return;
    const values = { gymName, grade, result };
    if (!isAttemptFormValid(values)) return;
    setIsSaving(true);
    try {
      await addAttempt(buildAttemptInput(values, pending));
      resetForm();
    } catch {
      // The store moves the clip before recording the attempt, so a failed move
      // leaves no dangling metadata record. Keep the form open to retry/discard.
      setIsSaving(false);
      Alert.alert(s.gymSaveErrorTitle, s.gymSaveErrorMessage);
    }
  }, [pending, isSaving, gymName, grade, result, addAttempt, resetForm, s]);

  const handleDiscard = useCallback(() => {
    if (!pending) return;
    Alert.alert(s.gymDiscardTitle, s.gymDiscardMessage, [
      { text: s.cancel, style: 'cancel' },
      {
        text: s.gymDiscard,
        style: 'destructive',
        onPress: () => {
          // Discard never touches the store — just drop the temp clip (idempotent).
          deleteVideoFile(pending.tempUri).catch(() => undefined);
          resetForm();
        },
      },
    ]);
  }, [pending, s, resetForm]);

  // --- Permissions still loading ---
  if (!cameraPerm || !micPerm) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <ActivityIndicator color="#3B82F6" />
        </View>
      </SafeAreaView>
    );
  }

  // --- Permission denied: explanatory screen + settings shortcut (no crash) ---
  if (!cameraPerm.granted || !micPerm.granted) {
    const canAsk = cameraPerm.canAskAgain || micPerm.canAskAgain;
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.permission}>
          <Text style={styles.permissionIcon}>🎥</Text>
          <Text style={styles.permissionTitle}>{s.gymPermissionTitle}</Text>
          <Text style={styles.permissionMessage}>{s.gymPermissionMessage}</Text>
          {canAsk && (
            <TouchableOpacity style={styles.primaryButton} onPress={handleRequestPermissions}>
              <Text style={styles.primaryButtonText}>{s.gymGrantPermission}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.secondaryButton} onPress={() => Linking.openSettings()}>
            <Text style={styles.secondaryButtonText}>{s.gymOpenSettings}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // --- Metadata form for the freshly-recorded clip ---
  if (pending) {
    const valid = isAttemptFormValid({ gymName, grade, result });
    return (
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.formContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.formTitle}>{s.gymFormTitle}</Text>
            <Text style={styles.formDuration}>{formatElapsed(pending.durationSec * 1000)}</Text>

            <Text style={styles.fieldLabel}>{s.gymNameLabel}</Text>
            <TextInput
              style={styles.input}
              value={gymName}
              onChangeText={setGymName}
              placeholder={s.gymNamePlaceholder}
              placeholderTextColor="#6B7280"
              editable={!isSaving}
            />

            <Text style={styles.fieldLabel}>{s.gymGradeLabel}</Text>
            <TextInput
              style={styles.input}
              value={grade}
              onChangeText={setGrade}
              placeholder={s.gymGradePlaceholder}
              placeholderTextColor="#6B7280"
              autoCapitalize="characters"
              editable={!isSaving}
            />

            <Text style={styles.fieldLabel}>{s.gymResultLabel}</Text>
            <View style={styles.resultRow}>
              <TouchableOpacity
                style={[styles.resultButton, result === 'send' && styles.resultButtonSend]}
                onPress={() => setResult('send')}
                disabled={isSaving}
              >
                <Text
                  style={[
                    styles.resultButtonText,
                    result === 'send' && styles.resultButtonTextActive,
                  ]}
                >
                  {s.gymResultSend}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.resultButton, result === 'attempt' && styles.resultButtonAttempt]}
                onPress={() => setResult('attempt')}
                disabled={isSaving}
              >
                <Text
                  style={[
                    styles.resultButtonText,
                    result === 'attempt' && styles.resultButtonTextActive,
                  ]}
                >
                  {s.gymResultAttempt}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.saveButton, (!valid || isSaving) && styles.buttonDisabled]}
              onPress={handleSave}
              disabled={!valid || isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveButtonText}>{s.gymSave}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.discardButton}
              onPress={handleDiscard}
              disabled={isSaving}
            >
              <Text style={styles.discardButtonText}>{s.gymDiscard}</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // --- Camera record view ---
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing={facing}
          mode="video"
          onCameraReady={() => setIsCameraReady(true)}
        />

        <View style={styles.topOverlay} pointerEvents="none">
          {isRecording ? (
            <View style={styles.recBadge}>
              <View style={styles.recDot} />
              <Text style={styles.recTime}>{formatElapsed(elapsedMs)}</Text>
            </View>
          ) : (
            <Text style={styles.recordHint}>{s.gymTitle}</Text>
          )}
        </View>

        {!isCameraReady && (
          <View style={styles.cameraLoading} pointerEvents="none">
            <Text style={styles.cameraLoadingText}>{s.gymCameraStarting}</Text>
          </View>
        )}

        <View style={styles.controls}>
          <View style={styles.controlSide}>
            {!isRecording && (
              <TouchableOpacity
                style={styles.flipButton}
                onPress={handleToggleFacing}
                accessibilityLabel={s.gymFlipCamera}
              >
                <Text style={styles.flipIcon}>🔄</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.controlCenter}>
            {!isRecording ? (
              <TouchableOpacity
                style={[styles.recordButton, !isCameraReady && styles.buttonDisabled]}
                onPress={handleRecord}
                disabled={!isCameraReady}
                accessibilityLabel={s.gymRecord}
              >
                <View style={styles.recordButtonInner} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.recordButton}
                onPress={handleStop}
                accessibilityLabel={s.gymStop}
              >
                <View style={styles.stopButtonInner} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.controlSide} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#111827',
  },
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Permission screen
  permission: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  permissionIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  permissionTitle: {
    color: '#F9FAFB',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  permissionMessage: {
    color: '#9CA3AF',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  primaryButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    alignItems: 'center',
    alignSelf: 'stretch',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#3B82F6',
    fontSize: 15,
    fontWeight: '600',
  },

  // Camera record view
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'flex-end',
  },
  camera: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  topOverlay: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  recBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 8,
  },
  recDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EF4444',
  },
  recTime: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  recordHint: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    overflow: 'hidden',
  },
  cameraLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraLoadingText: {
    color: '#9CA3AF',
    fontSize: 14,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
  },
  controlSide: {
    width: 60,
    alignItems: 'center',
  },
  controlCenter: {
    flex: 1,
    alignItems: 'center',
  },
  flipButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(31,41,55,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flipIcon: {
    fontSize: 22,
  },
  recordButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordButtonInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#EF4444',
  },
  stopButtonInner: {
    width: 30,
    height: 30,
    borderRadius: 6,
    backgroundColor: '#EF4444',
  },
  buttonDisabled: {
    opacity: 0.4,
  },

  // Metadata form
  formContent: {
    padding: 20,
    paddingBottom: 40,
  },
  formTitle: {
    color: '#F9FAFB',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 8,
  },
  formDuration: {
    color: '#3B82F6',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 12,
    fontVariant: ['tabular-nums'],
  },
  fieldLabel: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374151',
    color: '#F9FAFB',
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  resultRow: {
    flexDirection: 'row',
    gap: 12,
  },
  resultButton: {
    flex: 1,
    backgroundColor: '#1F2937',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374151',
    paddingVertical: 16,
    alignItems: 'center',
  },
  resultButtonSend: {
    backgroundColor: '#064E3B',
    borderColor: '#10B981',
  },
  resultButtonAttempt: {
    backgroundColor: '#3A2A0A',
    borderColor: '#F59E0B',
  },
  resultButtonText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '700',
  },
  resultButtonTextActive: {
    color: '#F9FAFB',
  },
  saveButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    marginTop: 28,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  discardButton: {
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  discardButtonText: {
    color: '#EF4444',
    fontSize: 15,
    fontWeight: '600',
  },
});
