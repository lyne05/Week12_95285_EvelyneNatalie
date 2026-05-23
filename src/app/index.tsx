import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Alert, Button, Platform, Text, View } from "react-native";

import { db } from "@/firebase";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  addFcmFailed,
  addFcmSuccess,
  addFirestoreFailed,
  addFirestoreSuccess,
} from "@/redux/notificationStats.slice";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function registerForPushNotificationsAsync() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    throw new Error("Permission notification belum diberikan.");
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  if (!projectId) {
    throw new Error("Project ID Expo/EAS tidak ditemukan.");
  }

  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}

async function sendPushNotification(expoPushToken: string, body: string) {
  const message = {
    to: expoPushToken,
    sound: "default",
    title: "Firebase Report",
    body,
    data: { someData: "goes here" },
  };

  const response = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-Encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(message),
  });

  if (!response.ok) {
    throw new Error("Gagal mengirim push notification.");
  }

  const result = await response.json();

  if (result?.data?.status === "error") {
    throw new Error(result.data.message ?? "FCM/Expo Push gagal.");
  }

  return result;
}

async function showLocalNotification(body: string) {
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: "Firebase Report",
      body,
      data: { someData: "goes here" },
      ...(Platform.OS === "android" ? { channelId: "default" } : {}),
    },
    trigger: null,
  });

  console.log("Local notification scheduled:", id);
}

function buildBody(
  firestoreSuccess: number,
  firestoreFailed: number,
  fcmSuccess: number,
  fcmFailed: number,
) {
  return (
    `Firestore success: ${firestoreSuccess}, ` +
    `Firestore failed: ${firestoreFailed}, ` +
    `FCM success: ${fcmSuccess}, ` +
    `FCM failed: ${fcmFailed}`
  );
}

async function withTimeout<T>(promise: Promise<T>, message: string, ms = 8000) {
  let timeoutId: ReturnType<typeof setTimeout>;

  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(message)), ms);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timeoutId!);
  }
}

export default function App() {
  const dispatch = useAppDispatch();
  const stats = useAppSelector((state) => state.notificationStats);

  const [expoPushToken, setExpoPushToken] = useState("");
  const [notification, setNotification] = useState<
    Notifications.Notification | undefined
  >(undefined);

  useEffect(() => {
    registerForPushNotificationsAsync()
      .then((token) => setExpoPushToken(token ?? ""))
      .catch((error) => {
        Alert.alert("Notification Error", String(error));
      });

    const notificationListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        setNotification(notification);
      },
    );

    const responseListener =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log(response);
      });

    return () => {
      notificationListener.remove();
      responseListener.remove();
    };
  }, []);

  const handleSend = async () => {
    let nextFirestoreSuccess = stats.firestoreSuccess;
    let nextFirestoreFailed = stats.firestoreFailed;
    let nextFcmSuccess = stats.fcmSuccess;
    let nextFcmFailed = stats.fcmFailed;

    try {
      await withTimeout(
        addDoc(collection(db, "notification_logs"), {
          expoPushToken,
          createdAt: serverTimestamp(),
          message: "Percobaan simpan data Week 13",
        }),
        "Firestore timeout",
      );

      dispatch(addFirestoreSuccess());
      nextFirestoreSuccess += 1;
    } catch (error) {
      dispatch(addFirestoreFailed());
      nextFirestoreFailed += 1;
      console.log("Firestore error:", error);
    }

    if (!expoPushToken) {
      dispatch(addFcmFailed());
      nextFcmFailed += 1;

      await showLocalNotification(
        buildBody(
          nextFirestoreSuccess,
          nextFirestoreFailed,
          nextFcmSuccess,
          nextFcmFailed,
        ),
      );

      return;
    }

    try {
      const body = buildBody(
        nextFirestoreSuccess,
        nextFirestoreFailed,
        nextFcmSuccess + 1,
        nextFcmFailed,
      );

      await withTimeout(
        sendPushNotification(expoPushToken, body),
        "FCM timeout",
      );

      dispatch(addFcmSuccess());
    } catch (error) {
      dispatch(addFcmFailed());
      nextFcmFailed += 1;
      console.log("FCM error:", error);

      await showLocalNotification(
        buildBody(
          nextFirestoreSuccess,
          nextFirestoreFailed,
          nextFcmSuccess,
          nextFcmFailed,
        ),
      );
    }
  };

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "space-around",
      }}
    >
      <Text>Your Expo push token: {expoPushToken}</Text>

      <View style={{ alignItems: "center" }}>
        <Text>Title: {notification && notification.request.content.title}</Text>

        <Text>Body: {notification && notification.request.content.body}</Text>

        <Text>
          Data:{" "}
          {notification && JSON.stringify(notification.request.content.data)}
        </Text>

        <Text>Firestore Success: {stats.firestoreSuccess}</Text>
        <Text>Firestore Failed: {stats.firestoreFailed}</Text>
        <Text>FCM Success: {stats.fcmSuccess}</Text>
        <Text>FCM Failed: {stats.fcmFailed}</Text>
      </View>

      <Button title="Press to Send Notification" onPress={handleSend} />
    </View>
  );
}
