import { Composition } from "remotion";
import { Kehdo } from "./Kehdo";
import { T } from "./theme";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="KehdoDemo"
      component={Kehdo}
      durationInFrames={Math.round(T.end * 30)}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
