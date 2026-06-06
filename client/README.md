# Mobile Client

Expo React Native app for learners. It uses Expo Router for navigation, React Native screens/components for UI, Stripe React Native for payment, and API calls through utility modules.

## Commands

```bash
npm install
npm start
npm run android
npm run ios
npm run web
npm exec tsc -- --noEmit
```

## Folder Map

- `app` - Expo Router route files.
- `screens` - screen implementations used by route files.
- `components` - reusable UI components.
- `assets` - images, icons, fonts, banners, animations.
- `hooks` - reusable hooks.
- `constants` - theme and static constants.
- `styles` - shared style objects.
- `types` - TypeScript declarations and domain types.
- `utils` - API URL and display helpers.
- `admin` - duplicated admin web app.
- `server` - duplicated backend app.

## Environment

Use `client/.env` for Expo public variables:

```env
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```
