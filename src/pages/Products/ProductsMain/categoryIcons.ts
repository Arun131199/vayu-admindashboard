import {
    Plane, Wrench, Headphones, BatteryCharging, Camera, Gamepad2, Zap, Navigation, Cog, Cpu,
    LayoutGrid, Tags, Box, Leaf, Droplets, Map, Wifi, Radio, Shield, Settings, Gauge, ScanLine,
    Flashlight, Puzzle, Hammer, Aperture, Video, Layers, Globe, Plug, Package, Satellite,
    type LucideIcon,
} from "lucide-react";


export const CATEGORY_ICONS: { key: string; label: string; Icon: LucideIcon }[] = [
    { key: "airplane-outline", label: "Drone", Icon: Plane },
    { key: "construct-outline", label: "Spare parts", Icon: Wrench },
    { key: "build-outline", label: "Tools", Icon: Hammer },
    { key: "headset-outline", label: "Accessories", Icon: Headphones },
    { key: "battery-charging-outline", label: "Battery", Icon: BatteryCharging },
    { key: "camera-outline", label: "Camera", Icon: Camera },
    { key: "videocam-outline", label: "Video", Icon: Video },
    { key: "aperture-outline", label: "Lens", Icon: Aperture },
    { key: "game-controller-outline", label: "Controller", Icon: Gamepad2 },
    { key: "flash-outline", label: "ESC / Power", Icon: Zap },
    { key: "power-outline", label: "Charger", Icon: Plug },
    { key: "navigate-outline", label: "GPS", Icon: Navigation },
    { key: "planet-outline", label: "Satellite", Icon: Satellite },
    { key: "cog-outline", label: "Motor", Icon: Cog },
    { key: "settings-outline", label: "Settings", Icon: Settings },
    { key: "hardware-chip-outline", label: "Flight board", Icon: Cpu },
    { key: "grid-outline", label: "Frames", Icon: LayoutGrid },
    { key: "layers-outline", label: "Layers", Icon: Layers },
    { key: "cube-outline", label: "Box", Icon: Box },
    { key: "archive-outline", label: "Package", Icon: Package },
    { key: "leaf-outline", label: "Agri", Icon: Leaf },
    { key: "water-outline", label: "Spray", Icon: Droplets },
    { key: "map-outline", label: "Mapping", Icon: Map },
    { key: "globe-outline", label: "Survey", Icon: Globe },
    { key: "wifi-outline", label: "Telemetry", Icon: Wifi },
    { key: "radio-outline", label: "Radio", Icon: Radio },
    { key: "shield-checkmark-outline", label: "Safety", Icon: Shield },
    { key: "speedometer-outline", label: "Sensors", Icon: Gauge },
    { key: "scan-outline", label: "Scanner", Icon: ScanLine },
    { key: "flashlight-outline", label: "Lights", Icon: Flashlight },
    { key: "extension-puzzle-outline", label: "Add-ons", Icon: Puzzle },
    { key: "pricetags-outline", label: "Other", Icon: Tags },
];

export const iconFor = (key?: string | null): LucideIcon | null =>
    CATEGORY_ICONS.find((i) => i.key === key)?.Icon ?? null;