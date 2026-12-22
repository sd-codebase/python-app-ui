/* amCharts 5 wrapper. The free licence shows the small amCharts logo; we leave it in place. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useLayoutEffect, useRef } from 'react';
import * as am5 from '@amcharts/amcharts5';
import am5themes_Animated from '@amcharts/amcharts5/themes/Animated';

export { am5 };
export const Am = ({ build, data, height = 320, show = true }: { build: (root: am5.Root, data: any) => void; data: any; height?: number; show?: boolean }) => {
  const ref = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(data);
  useLayoutEffect(() => {
    if (!show || !ref.current) return;
    const root = am5.Root.new(ref.current);
    root.setThemes([am5themes_Animated.new(root)]);
    root.interfaceColors.set('text', am5.color(0x64748b));
    root.container.set('paddingBottom', 26);
    build(root, data);
    return () => root.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, show]);
  return show ? <div ref={ref} style={{ height, width: '100%' }} /> : <div style={{ padding: '28px 0', textAlign: 'center', fontSize: 12, color: '#64748B' }}>Not enough data yet</div>;
};
