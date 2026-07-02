# Picture Frame — tvOS App (M2, not yet started)

Native SwiftUI app for Apple TV. Requires Xcode on macOS to build/run — not buildable in this repo's CI container.

Planned structure (see the root plan for full detail):

```
PictureFrame/
  Sources/
    App/
    Features/{Onboarding,FrameEditor,Gallery,Slideshow,Purchases,Settings}/
    Core/{Networking,Models,Persistence}/
    DesignSystem/
  PictureFrame.xcodeproj
```

Key pieces to build: `FrameRendererView` (image → matte → frame → brightness/warmth overlay), `SlideshowController`, an `ImageSourceProvider` abstraction (My Photos / Art Search / Presets), and a StoreKit2 `PurchaseView`. Consumes the backend via a Swift client generated from `shared/openapi/openapi.yaml`.
