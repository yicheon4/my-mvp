import { createContext, type PropsWithChildren, useContext, useEffect, useMemo, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { CheckIcon, ChevronDownIcon } from "@radix-ui/react-icons";
import { mobileAssets } from "./assets";
import { iphoneGeometry, pixelGeometry, type MobileDeviceGeometry } from "./geometry";

export type MobileDeviceId = "iphone" | "pixel-10";

type MobileDevicePreset = {
  id: MobileDeviceId;
  label: string;
  platform: "ios" | "android";
  bezel: string;
  bezelLayer: "above-screen" | "below-screen";
  geometry: MobileDeviceGeometry;
  camera?: {
    size: number;
    top: number;
  };
};

export const mobileDevices: Record<MobileDeviceId, MobileDevicePreset> = {
  iphone: {
    id: "iphone",
    label: "iPhone",
    platform: "ios",
    bezel: mobileAssets.iphoneBezel,
    bezelLayer: "above-screen",
    geometry: iphoneGeometry,
  },
  "pixel-10": {
    id: "pixel-10",
    label: "Pixel 10",
    platform: "android",
    bezel: mobileAssets.pixel10Bezel,
    bezelLayer: "below-screen",
    geometry: pixelGeometry,
    camera: {
      size: 32,
      top: 23,
    },
  },
};

/** On a narrow real screen (a phone held upright) the app fills the browser instead of a scaled preview frame. */
export const FIT_MAX_WIDTH = 600;

export type FitScreen = { width: number; height: number; top: number };

/** Visible area of the page. The visual viewport shrinks when the phone's own keyboard opens, so the app area
 *  shrinks with it; pinch zoom (scale > 1) is not treated as a smaller screen. Null on wider screens. */
function readFitScreen(): FitScreen | null {
  if (typeof window === "undefined" || window.innerWidth > FIT_MAX_WIDTH) return null;
  const width = document.documentElement.clientWidth || window.innerWidth;
  const vv = window.visualViewport;
  if (!vv || vv.scale > 1.01) return { width, height: window.innerHeight, top: 0 };
  return { width, height: Math.round(vv.height), top: Math.max(0, Math.round(vv.offsetTop)) };
}

function useFitScreen() {
  const [fit, setFit] = useState<FitScreen | null>(readFitScreen);

  useEffect(() => {
    const update = () =>
      setFit((current) => {
        const next = readFitScreen();
        if (current && next && current.width === next.width && current.height === next.height && current.top === next.top) {
          return current;
        }
        return next;
      });
    const vv = window.visualViewport;

    update();
    window.addEventListener("resize", update);
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);

    return () => {
      window.removeEventListener("resize", update);
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
    };
  }, []);

  return fit;
}

type MobileDeviceContextValue = {
  device: MobileDevicePreset;
  deviceId: MobileDeviceId;
  setDeviceId: (deviceId: MobileDeviceId) => void;
  /** Set when the app fills a narrow real screen: no bezel, picker, simulated keyboard or status chrome. */
  fit: FitScreen | null;
};

const MobileDeviceContext = createContext<MobileDeviceContextValue | null>(null);

export function MobileDeviceProvider({ children }: PropsWithChildren) {
  const [deviceId, setDeviceId] = useState<MobileDeviceId>("iphone");
  const fit = useFitScreen();
  const value = useMemo(() => {
    const preset = mobileDevices[deviceId];
    // On a real phone the screen is the browser's visible area and the keyboard is the phone's own, so the
    // simulated keyboard has no height. Safe areas stay as designed so app spacing does not change.
    const device: MobileDevicePreset = fit
      ? {
          ...preset,
          geometry: {
            ...preset.geometry,
            screen: { x: 0, y: 0, width: fit.width, height: fit.height, radius: 0 },
            keyboard: { height: 0 },
          },
        }
      : preset;
    return { device, deviceId, setDeviceId, fit };
  }, [deviceId, fit]);

  return <MobileDeviceContext.Provider value={value}>{children}</MobileDeviceContext.Provider>;
}

export function useMobileDevice() {
  const context = useContext(MobileDeviceContext);

  if (!context) {
    throw new Error("useMobileDevice must be used inside MobileDeviceProvider");
  }

  return context;
}

export function DevicePicker() {
  const { device, deviceId, setDeviceId } = useMobileDevice();

  return (
    <DropdownMenu.Root>
      <div className="device-menu-bar" data-testid="device-menu-bar">
        <DropdownMenu.Trigger asChild>
          <button
            className="device-picker-trigger"
            data-testid="device-picker"
            aria-label={`Preview device: ${device.label}`}
            type="button"
          >
            <span>{device.label}</span>
            <ChevronDownIcon aria-hidden="true" />
          </button>
        </DropdownMenu.Trigger>
      </div>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="device-picker-menu" align="end" sideOffset={8} collisionPadding={12}>
          <DropdownMenu.RadioGroup
            value={deviceId}
            onValueChange={(value) => setDeviceId(value as MobileDeviceId)}
          >
            {Object.values(mobileDevices).map((option) => (
              <DropdownMenu.RadioItem
                key={option.id}
                className="device-picker-item"
                value={option.id}
                data-testid={`device-option-${option.id}`}
              >
                <span>{option.label}</span>
                <DropdownMenu.ItemIndicator className="device-picker-check">
                  <CheckIcon aria-hidden="true" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
