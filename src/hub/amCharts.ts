/* eslint-disable @typescript-eslint/no-explicit-any */
import * as am5 from '@amcharts/amcharts5';
import * as am5xy from '@amcharts/amcharts5/xy';
import * as am5radar from '@amcharts/amcharts5/radar';
import * as am5percent from '@amcharts/amcharts5/percent';
import * as am5flow from '@amcharts/amcharts5/flow';

const c = (hex: string) => am5.color(hex as any);

export const trendChart = (root: am5.Root, data: { name: string; value: number }[]) => {
  const chart = root.container.children.push(am5xy.XYChart.new(root, { panX: false, panY: false, paddingLeft: 0, paddingRight: 16 }));
  const x = chart.xAxes.push(am5xy.CategoryAxis.new(root, { categoryField: 'name', renderer: am5xy.AxisRendererX.new(root, { minGridDistance: 40 }) }));
  x.get('renderer').grid.template.set('visible', false);
  x.data.setAll(data);
  const y = chart.yAxes.push(am5xy.ValueAxis.new(root, { min: 0, max: 100, numberFormat: "#'%'", renderer: am5xy.AxisRendererY.new(root, {}) }));
  y.get('renderer').grid.template.setAll({ stroke: c('#E2E8F0'), strokeDasharray: [3, 4] });
  const s = chart.series.push(am5xy.SmoothedXLineSeries.new(root, { xAxis: x, yAxis: y, valueYField: 'value', categoryXField: 'name', stroke: c('#5B21B6'), fill: c('#5B21B6'), tooltip: am5.Tooltip.new(root, { labelText: '{categoryX}: {valueY}%' }) }));
  s.strokes.template.setAll({ strokeWidth: 4 });
  s.fills.template.setAll({ visible: true, fillGradient: am5.LinearGradient.new(root, { rotation: 90, stops: [{ color: c('#5B21B6'), opacity: 0.55 }, { color: c('#5B21B6'), opacity: 0 }] }) });
  s.bullets.push(() => am5.Bullet.new(root, { sprite: am5.Circle.new(root, { radius: 7, fill: c('#FFFFFF'), stroke: c('#5B21B6'), strokeWidth: 3 }) }));
  s.bullets.push(() => am5.Bullet.new(root, { locationY: 0, sprite: am5.Label.new(root, { text: '{valueY}%', populateText: true, fontWeight: '600', fill: c('#0F172A'), centerX: am5.p50, centerY: am5.p100, dy: -12 }) }));
  s.data.setAll(data);
  s.appear(1000);
  chart.appear(1000, 100);
};

export const radarChart = (root: am5.Root, d: { axes: string[]; series: { name: string; color: string; values: number[] }[] }) => {
  const chart = root.container.children.push(am5radar.RadarChart.new(root, { panX: false, panY: false, radius: am5.percent(72), innerRadius: am5.percent(6), height: am5.percent(88) }));
  const x = chart.xAxes.push(am5xy.CategoryAxis.new(root, { categoryField: 'axis', renderer: am5radar.AxisRendererCircular.new(root, {}) }));
  x.get('renderer').labels.template.setAll({ fontSize: 12 });
  x.data.setAll(d.axes.map((a) => ({ axis: a })));
  const y = chart.yAxes.push(am5xy.ValueAxis.new(root, { min: 0, max: 100, renderer: am5radar.AxisRendererRadial.new(root, {}) }));
  y.get('renderer').labels.template.set('forceHidden', true);
  y.get('renderer').grid.template.setAll({ stroke: c('#E2E8F0') });
  d.series.forEach((sr) => {
    const s = chart.series.push(am5radar.RadarLineSeries.new(root, { name: sr.name, xAxis: x, yAxis: y, valueYField: 'v', categoryXField: 'axis', stroke: c(sr.color), fill: c(sr.color), tooltip: am5.Tooltip.new(root, { labelText: '{name} · {categoryX}: {valueY}' }) }));
    s.strokes.template.set('strokeWidth', 3);
    s.fills.template.setAll({ visible: true, fillOpacity: 0.28 });
    s.bullets.push(() => am5.Bullet.new(root, { sprite: am5.Circle.new(root, { radius: 4, fill: c(sr.color) }) }));
    s.data.setAll(d.axes.map((a, i) => ({ axis: a, v: sr.values[i] })));
    s.appear(1000);
  });
  root.container.set('layout', root.verticalLayout);
  const legend = root.container.children.push(am5.Legend.new(root, { centerX: am5.p50, x: am5.p50 }));
  legend.data.setAll(chart.series.values);
  chart.appear(1000, 100);
};

export const donutChart = (root: am5.Root, data: { name: string; value: number; color: string }[]) => {
  const chart = root.container.children.push(am5percent.PieChart.new(root, { innerRadius: am5.percent(62), layout: root.verticalLayout }));
  const s = chart.series.push(am5percent.PieSeries.new(root, { valueField: 'value', categoryField: 'name', fillField: 'color' }));
  s.slices.template.setAll({ stroke: c('#FFFFFF'), strokeWidth: 4, cornerRadius: 10, tooltipText: '{category}: {value} ({valuePercentTotal.formatNumber("0.0")}%)' });
  s.labels.template.set('forceHidden', true);
  s.ticks.template.set('forceHidden', true);
  s.data.setAll(data.map((x) => ({ ...x, color: c(x.color) })));
  const total = data.reduce((a, b) => a + b.value, 0);
  s.children.push(am5.Label.new(root, { text: `[fontSize:28px bold #0F172A]${total}[/]\n[fontSize:12px]questions[/]`, textAlign: 'center', centerX: am5.p50, centerY: am5.p50 }));
  const legend = chart.children.push(am5.Legend.new(root, { centerX: am5.p50, x: am5.p50 }));
  legend.data.setAll(s.dataItems);
  s.appear(1000, 100);
};

export const sankeyChart = (root: am5.Root, links: { from: string; to: string; value: number }[]) => {
  const s = root.container.children.push(am5flow.Sankey.new(root, { sourceIdField: 'from', targetIdField: 'to', valueField: 'value', paddingRight: 100, nodeWidth: 16, nodePadding: 24 }));
  s.nodes.get('colors')!.set('colors', ['#5B21B6', '#1D4ED8', '#94A3B8', '#16A34A', '#DC2626'].map(c));
  s.links.template.setAll({ fillOpacity: 0.55 });
  s.nodes.labels.template.setAll({ fontSize: 13, fontWeight: '600', fill: c('#0F172A') });
  s.data.setAll(links);
  s.appear(1000, 100);
};
