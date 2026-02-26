import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator } from 'react-native';
import { AuthProvider, useAuth } from './src/hooks/useAuth';
import LoginScreen from './src/screens/LoginScreen';
import WorkoutsScreen from './src/screens/WorkoutsScreen';
import AddWorkoutScreen from './src/screens/AddWorkoutScreen';
import LeaderboardScreen from './src/screens/LeaderboardScreen';
import ProfileScreen from './src/screens/ProfileScreen';

export type RootStackParamList = {
  Workouts: undefined;
  AddWorkout: undefined;
  Leaderboard: undefined;
  Profile: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Workouts">
        <Stack.Screen name="Workouts" options={{ title: 'My Workouts' }}>
          {({ navigation }) => (
            <WorkoutsScreen
              onAdd={() => navigation.navigate('AddWorkout')}
              onSelect={(id) => navigation.navigate('Workouts', { workoutId: id } as any)}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="AddWorkout" options={{ title: 'New Workout', presentation: 'modal' }}>
          {({ navigation }) => (
            <AddWorkoutScreen
              onSaved={() => navigation.goBack()}
              onCancel={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="Leaderboard" component={LeaderboardScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppNavigator />
    </AuthProvider>
  );
}
