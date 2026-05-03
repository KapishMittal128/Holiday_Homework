import { Composition } from 'remotion';
import { WinCoreSaas } from './WinCoreSaas';

export const RemotionRoot = () => {
  return (
    <Composition
      id="WinCoreSaas"
      component={WinCoreSaas}
      durationInFrames={450}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
