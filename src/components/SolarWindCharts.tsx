import React, { useId, useMemo } from 'react';
import { Alert, Box, Chip, Grid, Paper, Typography, useTheme } from '@mui/material';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MagData, PlasmaData } from '../api/noaaApi';
import {
  SOLAR_WIND_WINDOW_MS,
  SolarWindPoint,
  getEarthArrival,
  latestValue,
  toSeries,
} from '../utils/solarWind';
import { formatUtcTime } from '../utils/utcTime';

const SOUTH_COLOR = '#f44336';
const NORTH_COLOR = '#2e9e3f';

interface PanelProps {
  testId: string;
  title: string;
  unit: string;
  axisLabel: string;
  decimals: number;
  color: string;
  series: SolarWindPoint[];
  timeDomain: [number, number];
  earthMarkerTime: number | null;
  // Bz is drawn as a signed line: red while southward, green while northward
  signed?: boolean;
  // Start the value axis at zero instead of fitting it to the data
  zeroBased?: boolean;
}

const TICK_INTERVAL_MS = 30 * 60 * 1000;

const timeTicks = ([start, end]: [number, number]): number[] => {
  const ticks: number[] = [];
  for (let tick = Math.ceil(start / TICK_INTERVAL_MS) * TICK_INTERVAL_MS; tick <= end; tick += TICK_INTERVAL_MS) {
    ticks.push(tick);
  }
  return ticks;
};

// Vertical caption placed just right of the marker line so the line does not strike through it
const EarthLabel = ({ viewBox, fill }: { viewBox?: { x: number; y: number }; fill: string }) => {
  if (!viewBox) {
    return null;
  }
  const x = viewBox.x + 13;
  const y = viewBox.y + 4;
  return (
    <text x={x} y={y} transform={`rotate(-90 ${x} ${y})`} textAnchor="end" fill={fill} fontSize={12}>
      Earth
    </text>
  );
};

const formatTime = (time: number) => formatUtcTime(time);

const SolarWindPanel: React.FC<PanelProps> = ({
  testId, title, unit, axisLabel, decimals, color, series, timeDomain, earthMarkerTime, signed = false, zeroBased = false,
}) => {
  const theme = useTheme();
  const gradientId = useId().replace(/:/g, '');
  const current = latestValue(series);
  const axisColor = theme.palette.text.secondary;

  // Fraction of the line's height (top down) that lies above zero
  const zeroOffset = useMemo(() => {
    const values = series.map(point => point.value).filter((value): value is number => value !== null);
    if (values.length === 0) {
      return 0;
    }
    const max = Math.max(...values);
    const min = Math.min(...values);
    if (max <= 0) {
      return 0;
    }
    if (min >= 0) {
      return 1;
    }
    return max / (max - min);
  }, [series]);

  const showEarthMarker =
    earthMarkerTime !== null && earthMarkerTime >= timeDomain[0] && earthMarkerTime <= timeDomain[1];

  return (
    <Paper variant="outlined" sx={{ p: 1.5 }} data-testid={testId}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, gap: 1 }}>
        <Typography variant="subtitle2" sx={{ textTransform: 'uppercase', fontWeight: 'bold' }}>
          {title}
        </Typography>
        <Chip
          size="small"
          label={
            current === null ? '—' : (
              <>
                <span>{`${current.toFixed(decimals)} ${unit}`}</span>
                {signed && (
                  <Box
                    component="span"
                    sx={{ ml: 0.5, fontWeight: 'bold', color: current < 0 ? SOUTH_COLOR : NORTH_COLOR }}
                  >
                    {current < 0 ? 'South' : 'North'}
                  </Box>
                )}
              </>
            )
          }
          sx={{ fontWeight: 'bold' }}
        />
      </Box>
      <Box sx={{ width: '100%', height: 222 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 15, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`${gradientId}-fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.9} />
                <stop offset="100%" stopColor={color} stopOpacity={0.35} />
              </linearGradient>
              <linearGradient id={`${gradientId}-sign`} x1="0" y1="0" x2="0" y2="1">
                <stop offset={zeroOffset} stopColor={NORTH_COLOR} />
                <stop offset={zeroOffset} stopColor={SOUTH_COLOR} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={theme.palette.divider} vertical={false} />
            <XAxis
              dataKey="time"
              type="number"
              scale="time"
              domain={timeDomain}
              ticks={timeTicks(timeDomain)}
              tickFormatter={formatTime}
              tick={{ fontSize: 12, fill: axisColor }}
              stroke={axisColor}
              height={48}
              label={{ value: 'Time (UTC)', position: 'insideBottom', offset: 6, fill: axisColor, fontSize: 12 }}
            />
            <YAxis
              domain={zeroBased ? [0, 'auto'] : ['auto', 'auto']}
              tick={{ fontSize: 12, fill: axisColor }}
              stroke={axisColor}
              width={50}
              label={{ value: axisLabel, angle: -90, position: 'insideLeft', fill: axisColor, fontSize: 12 }}
            />
            <Tooltip
              isAnimationActive={false}
              labelFormatter={label => `${formatTime(Number(label))} UTC`}
              formatter={(value: number) => [`${value.toFixed(decimals)} ${unit}`, title]}
              contentStyle={{
                backgroundColor: theme.palette.background.paper,
                borderColor: theme.palette.divider,
              }}
            />
            {signed && <ReferenceArea y1={0} fill={NORTH_COLOR} fillOpacity={0.15} ifOverflow="hidden" />}
            {signed && <ReferenceArea y2={0} fill={SOUTH_COLOR} fillOpacity={0.15} ifOverflow="hidden" />}
            {signed && <ReferenceLine y={0} stroke={axisColor} strokeOpacity={0.6} />}
            <Area
              type="linear"
              dataKey="value"
              stroke={signed ? `url(#${gradientId}-sign)` : color}
              strokeWidth={signed ? 2 : 1.5}
              fill={signed ? 'none' : `url(#${gradientId}-fill)`}
              connectNulls={false}
              isAnimationActive={false}
              dot={false}
            />
            {showEarthMarker && (
              <ReferenceLine
                x={earthMarkerTime as number}
                stroke={theme.palette.text.primary}
                strokeOpacity={0.7}
                strokeWidth={2}
                label={<EarthLabel fill={theme.palette.text.primary} />}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
};

interface SolarWindChartsProps {
  magData: MagData[];
  plasmaData: PlasmaData[];
  // Actual upstream distance of the measuring spacecraft; null falls back to the nominal L1 distance
  l1DistanceKm?: number | null;
}

const SolarWindCharts: React.FC<SolarWindChartsProps> = ({ magData, plasmaData, l1DistanceKm = null }) => {
  const earthArrival = useMemo(() => getEarthArrival(plasmaData, l1DistanceKm), [plasmaData, l1DistanceKm]);

  const { timeDomain, speed, density, bt, bz } = useMemo(() => {
    const lastTimes = [magData, plasmaData]
      .filter(samples => samples.length > 0)
      .map(samples => samples[samples.length - 1].timeTag.getTime());
    const endTime = lastTimes.length > 0 ? Math.max(...lastTimes) : Date.now();

    return {
      timeDomain: [endTime - SOLAR_WIND_WINDOW_MS, endTime] as [number, number],
      speed: toSeries(plasmaData, sample => sample.speed, endTime),
      density: toSeries(plasmaData, sample => sample.protonDensity, endTime),
      bt: toSeries(magData, sample => sample.bt, endTime),
      bz: toSeries(magData, sample => sample.bz_gsm, endTime),
    };
  }, [magData, plasmaData]);

  const shared = { timeDomain, earthMarkerTime: earthArrival ? earthArrival.markerTime : null };

  return (
    <Box>
      {earthArrival && (
        <Alert severity="info" icon={false} sx={{ mb: 2 }} data-testid="propagation-banner">
          With the current speed, it will take the solar wind{' '}
          <strong>{Math.round(earthArrival.propagationMinutes)} minutes</strong> to propagate from L1 to Earth
          {l1DistanceKm !== null && ` (spacecraft ${Math.round(l1DistanceKm).toLocaleString('en-US')} km upstream)`}.
        </Alert>
      )}
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <SolarWindPanel
            testId="panel-speed" title="Solar wind speed" unit="km/sec" axisLabel="km/sec"
            decimals={1} color="#f5a623" series={speed} {...shared}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <SolarWindPanel
            testId="panel-density" title="Density" unit="p/cm³" axisLabel="p/cm³"
            decimals={2} color="#7ed321" series={density} zeroBased {...shared}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <SolarWindPanel
            testId="panel-bt" title="Interplanetary magnetic field (Bt)" unit="nT" axisLabel="nT"
            decimals={2} color="#e6e619" series={bt} zeroBased {...shared}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <SolarWindPanel
            testId="panel-bz" title="IMF direction (Bz)" unit="nT" axisLabel="nT"
            decimals={2} color={SOUTH_COLOR} series={bz} signed {...shared}
          />
        </Grid>
      </Grid>
    </Box>
  );
};

export default React.memo(SolarWindCharts);