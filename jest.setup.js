// Jest setup: mock AsyncStorage with the in-memory mock the package ships so the
// persist-backed stores work in unit tests without native modules.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
