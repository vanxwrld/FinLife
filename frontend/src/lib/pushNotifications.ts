import Constants from 'expo-constants';
import * as Device from 'expo-device';
import {
  AndroidImportance,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

if (Platform.OS !== 'web') {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) {
    return null;
  }

  try {
    if (Platform.OS === 'android') {
      await setNotificationChannelAsync('default', {
        name: 'Notifikasi FinLife',
        importance: AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#3B5BDB',
      });
    }

    const { status: existingStatus } = await getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      return null;
    }

    const projectId =
      (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)
        ?.projectId ??
      (Constants as unknown as { easConfig?: { projectId?: string } }).easConfig
        ?.projectId;

    const tokenRes = await getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    return tokenRes.data || null;
  } catch {
    return null;
  }
}

export function subscribePushNotifications(onReceived: () => void): () => void {
  if (Platform.OS === 'web') {
    return () => {};
  }

  const receivedSub = addNotificationReceivedListener(() => {
    onReceived();
  });
  const responseSub = addNotificationResponseReceivedListener(() => {
    onReceived();
  });

  return () => {
    receivedSub.remove();
    responseSub.remove();
  };
}
