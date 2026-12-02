import { useEffect, type PropsWithChildren } from "react";
import { MobileDeviceProvider, useMobileDevice } from "./Device";
import { KeyboardDock, KeyboardProvider, useKeyboard } from "./Keyboard";
import { PhoneFrame } from "./PhoneFrame";
import { HomeIndicator, StatusBar } from "./components";

export function MobileRuntime({ children }: PropsWithChildren) {
  return (
    <MobileDeviceProvider>
      <PhoneFrame>
        <KeyboardProvider>
          <RuntimeLayers>{children}</RuntimeLayers>
        </KeyboardProvider>
      </PhoneFrame>
    </MobileDeviceProvider>
  );
}

/** A narrow real screen already has its own status bar, home indicator and keyboard, so the simulated ones are
 *  only drawn inside the preview frame. */
function RuntimeLayers({ children }: PropsWithChildren) {
  const { fit } = useMobileDevice();

  return (
    <>
      <KeyboardPreview />
      {fit ? null : <StatusBar />}
      <MobileAppViewport>{children}</MobileAppViewport>
      {fit ? null : <HomeIndicator />}
      {fit ? null : <KeyboardDock />}
    </>
  );
}

function MobileAppViewport({ children }: PropsWithChildren) {
  const { device } = useMobileDevice();
  const keyboard = useKeyboard();

  return (
    <div
      className="mobile-app-viewport"
      data-keyboard-visible={keyboard.visible ? "true" : "false"}
      data-platform={device.platform}
      data-testid="mobile-app-viewport"
    >
      {children}
    </div>
  );
}

function KeyboardPreview() {
  const keyboard = useKeyboard();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("keyboard") === "1") {
      keyboard.show();
    }
  }, [keyboard]);

  return null;
}
