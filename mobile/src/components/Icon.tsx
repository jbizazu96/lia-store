import Svg, {Path} from "react-native-svg";
import {ICON_SHAPES} from "@/components/iconShapes";
import {colors} from "@/theme";

export type IconName = keyof typeof ICON_SHAPES;

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  filled?: boolean;
  /* How thick the lines are. */
  weight?: number;
}

/* Only decoration for screen readers: label the button around it. */
export function Icon({name, size = 22, color = colors.text, filled, weight = 2}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessible={false}>
      <Path
        d={ICON_SHAPES[name]}
        fill={filled ? color : "none"}
        stroke={color}
        strokeWidth={weight}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
