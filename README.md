# Water Alarm (Expo + React Native + TypeScript)

App para recordar beber agua con notificaciones locales.

## Stack
- Expo SDK 54 + TypeScript
- Expo Router (flujo por rutas)
- `expo-notifications` para recordatorios locales
- `@react-native-async-storage/async-storage` para persistencia

## Por que AsyncStorage
Se usa `AsyncStorage` porque los datos guardados no son sensibles (peso, horarios, toggle y progreso diario). Es simple, estable y suficiente para este caso.

## Estructura
- `app/` rutas (`index`, `onboarding`, `home`, `settings`)
- `components/` UI reusable
- `services/notifications.ts` permisos, cancelacion y schedule
- `storage/app-storage.ts` estado persistido
- `utils/hydration.ts` logica de hidratacion
- `hooks/use-app-state.tsx` estado global y orquestacion
- `utils/__tests__/hydration.test.ts` pruebas unitarias

## Formula de Frank Suarez
Archivo: `utils/hydration.ts`

Busca:
```ts
export const FRANK_SUAREZ_MULTIPLIER = 0.035;
```

Arriba hay un comentario para ajustar la formula exacta segun tu referencia.

## Notificaciones iOS/Android
- iOS: `NSUserNotificationUsageDescription` en `app.json`
- Android: permiso `POST_NOTIFICATIONS` y canal `water-reminders`
- La app pide permiso al activar recordatorios.

## Scheduling
- Se programa una ventana movil de proximas 24 horas.
- Al iniciar app y al editar settings se cancelan IDs previos y se reprograma.
- IDs programados se guardan para poder cancelar y reconstruir el schedule.

## Instalar y correr
```bash
npm install
npm run start
```

Atajos:
```bash
npm run android
npm run ios
npm run web
```

## Tests
```bash
npm run test
```

## Flujo
1. `app/index.tsx`: pantalla Splash/Loading + redireccion.
2. Si faltan settings: `app/onboarding.tsx`.
3. Si ya existen settings: `app/home.tsx`.
4. `app/settings.tsx`: edicion y reprogramacion.
