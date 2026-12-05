import axios from 'axios';

// Nominal Earth-L1 distance, used when the spacecraft's actual position is unknown
export const NOMINAL_L1_DISTANCE_KM = 1500000;

// Set up API endpoints
const KP_INDEX_URL = process.env.REACT_APP_KP_INDEX_URL || 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json';
const KP_FORECAST_URL = process.env.REACT_APP_KP_FORECAST_URL || 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json';
const ALERTS_URL = process.env.REACT_APP_ALERTS_URL || 'https://services.swpc.noaa.gov/products/alerts.json';
const NOAA_MAG_URL = process.env.REACT_APP_NOAA_MAG_URL || 'https://services.swpc.noaa.gov/json/rtsw/rtsw_mag_1m.json';
const NOAA_PLASMA_URL = process.env.REACT_APP_NOAA_PLASMA_URL || 'https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json';
const NOAA_EPHEMERIDES_URL = process.env.REACT_APP_NOAA_EPHEMERIDES_URL || 'https://services.swpc.noaa.gov/json/rtsw/rtsw_ephemerides_1h.json';
// Define data types
export interface KpIndexData {
  timeTag: Date;
  kpValue: number;
  aRunning: number;
  stationCount: number;
  color: string;
}

export interface KpForecastData {
  timeTag: Date;
  kpValue: number;
  observed: 'observed' | 'estimated' | 'predicted';
  noaaScale: string;
}

export interface AlertsData {
  product_id: string;
  issue_datetime: string;
  message: string;
}

export interface MagData {
  timeTag: Date;
  bx_gsm: number;
  by_gsm: number;
  bz_gsm: number;
  lon_gsm: number;
  lat_gsm: number;
  bt: number;
}

export interface PlasmaData {
  timeTag: Date;
  protonDensity: number;
  speed: number;
  temperature: number;
}

// Function to map Kp values to colors
export const mapKpToColor = (kpValue: number): string => {
  kpValue = Math.ceil(kpValue);
  if (kpValue < 5) {
    return 'green';
  } else if (kpValue === 5) {
    return 'yellow';
  } else if (kpValue === 6) {
    return 'orange';
  } else if (kpValue === 7) {
    return 'red';
  } else if (kpValue >= 8 && kpValue <= 9) {
    return 'darkred';
  } else {
    return 'brown';
  }
};

// Function to map NOAA scale based on Kp value
export const mapKpToNoaaScale = (kpValue: number): string => {
  kpValue = Math.ceil(kpValue);
  if (kpValue < 5) {
    return 'G0';
  } else if (kpValue === 5) {
    return 'G1';
  } else if (kpValue === 6) {
    return 'G2';
  } else if (kpValue === 7) {
    return 'G3';
  } else if (kpValue === 8) {
    return 'G4';
  } else {
    return 'G5';
  }
};

interface NoaaKpIndexRow {
  time_tag: string;
  Kp: number;
  a_running: number;
  station_count: number;
}

interface NoaaKpForecastRow {
  time_tag: string;
  kp: number;
  observed: string;
  noaa_scale: string | null;
}

// SWPC publishes UTC timestamps without a timezone suffix.
const parseNoaaTime = (timeTag: string): Date =>
  new Date(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(timeTag) ? `${timeTag}Z` : timeTag);

// Function to fetch and process Kp index data
export const fetchKpIndexData = async (): Promise<KpIndexData[]> => {
  try {
    const response = await axios.get(KP_INDEX_URL);
    const data = response.data;

    if (!Array.isArray(data)) {
      throw new Error('Unexpected Kp index data format: expected an array');
    }

    if (!Array.isArray(data[0])) {
      return data.map((row: NoaaKpIndexRow) => ({
        timeTag: parseNoaaTime(row.time_tag),
        kpValue: row.Kp,
        aRunning: row.a_running,
        stationCount: row.station_count,
        color: mapKpToColor(row.Kp),
      }));
    }

    // Legacy tabular feed: skip the header row
    const processedData = data.slice(1).map((row: any) => {
      const kpValue = parseFloat(row[1]);
      return {
        timeTag: new Date(row[0]),
        kpValue: kpValue,
        aRunning: parseFloat(row[2]),
        stationCount: parseInt(row[3]),
        color: mapKpToColor(kpValue)
      };
    });

    return processedData;
  } catch (error) {
    console.error('Error fetching Kp index data:', error);
    throw error;
  }
};

interface RtswSample {
  time_tag: string;
  active: boolean;
}

interface RtswWindSample extends RtswSample {
  proton_density: number | null;
  proton_speed: number | null;
  proton_temperature: number | null;
}

interface RtswMagSample extends RtswSample {
  bx_gsm: number | null;
  by_gsm: number | null;
  bz_gsm: number | null;
  phi_gsm: number | null;
  theta_gsm: number | null;
  bt: number | null;
}

interface RtswEphemerisSample extends RtswSample {
  x_gse: number | null;
}

const activeRtswSamples = <T extends RtswSample>(samples: T[]): T[] =>
  samples.filter(sample => sample.active === true)
    .sort((a, b) => a.time_tag.localeCompare(b.time_tag));

// Function to fetch and process NOAA magnetic field data
export const fetchMagData = async (): Promise<MagData[]> => {
  try {
    const response = await axios.get(NOAA_MAG_URL);
    const data = response.data;

    if (!Array.isArray(data)) {
      throw new Error('Unexpected mag data format: expected an array');
    }

    if (!Array.isArray(data[0])) {
      return activeRtswSamples<RtswMagSample>(data).map(row => ({
        timeTag: parseNoaaTime(row.time_tag),
        bx_gsm: row.bx_gsm ?? NaN,
        by_gsm: row.by_gsm ?? NaN,
        bz_gsm: row.bz_gsm ?? NaN,
        lon_gsm: row.phi_gsm ?? NaN,
        lat_gsm: row.theta_gsm ?? NaN,
        bt: row.bt ?? NaN,
      }));
    }

    // Legacy tabular feed: skip the header row
    const processedData = data.slice(1).map((row: any) => {
      return {
        timeTag: new Date(row[0]),
        bx_gsm: parseFloat(row[1]),
        by_gsm: parseFloat(row[2]),
        bz_gsm: parseFloat(row[3]),
        lon_gsm: parseFloat(row[4]),
        lat_gsm: parseFloat(row[5]),
        bt: parseFloat(row[6])
      };
    });

    return processedData;
  } catch (error) {
    console.error('Error fetching NOAA magnetic field data:', error);
    throw error;
  }
};

// Function to fetch and process NOAA plasma data
export const fetchPlasmaData = async (): Promise<PlasmaData[]> => {
  try {
    const response = await axios.get(NOAA_PLASMA_URL);
    const data = response.data;

    if (!Array.isArray(data)) {
      throw new Error('Unexpected plasma data format: expected an array');
    }

    if (!Array.isArray(data[0])) {
      return activeRtswSamples<RtswWindSample>(data).map(row => ({
        timeTag: parseNoaaTime(row.time_tag),
        protonDensity: row.proton_density ?? NaN,
        speed: row.proton_speed ?? NaN,
        temperature: row.proton_temperature ?? NaN,
      }));
    }

    // Legacy tabular feed: skip the header row
    const processedData = data.slice(1).map((row: any) => {
      return {
        timeTag: new Date(row[0]),
        protonDensity: parseFloat(row[1]),
        speed: parseFloat(row[2]),
        temperature: parseFloat(row[3]),
      };
    });

    return processedData;
  } catch (error) {
    console.error('Error fetching NOAA plasma data:', error);
    throw error;
  }
};

// Function to fetch how far upstream (towards the Sun, along GSE X) the active spacecraft is, in km
export const fetchL1Distance = async (): Promise<number> => {
  try {
    const response = await axios.get(NOAA_EPHEMERIDES_URL);
    const data = response.data;

    if (!Array.isArray(data)) {
      throw new Error('Unexpected ephemeris data format: expected an array');
    }

    const positions = activeRtswSamples<RtswEphemerisSample>(data)
      .filter(sample => typeof sample.x_gse === 'number' && sample.x_gse > 0);
    const latest = positions[positions.length - 1];

    if (!latest) {
      throw new Error('No active spacecraft position in ephemeris data');
    }

    return latest.x_gse as number;
  } catch (error) {
    console.error('Error fetching NOAA ephemeris data:', error);
    throw error;
  }
};

// Function to fetch and process Kp forecast data
export const fetchKpForecastData = async (): Promise<KpForecastData[]> => {
  try {
    const response = await axios.get(KP_FORECAST_URL);
    const data = response.data;

    if (!Array.isArray(data)) {
      throw new Error('Unexpected Kp forecast data format: expected an array');
    }

    if (!Array.isArray(data[0])) {
      const rows: NoaaKpForecastRow[] = data;
      return rows
        .filter((row): row is NoaaKpForecastRow & Pick<KpForecastData, 'observed'> =>
          row.observed === 'estimated' || row.observed === 'predicted'
        )
        .map(row => ({
          timeTag: parseNoaaTime(row.time_tag),
          kpValue: row.kp,
          observed: row.observed,
          noaaScale: row.noaa_scale ?? mapKpToNoaaScale(row.kp),
        }));
    }

    // Legacy tabular feed: skip the header row
    const processedData = data.slice(1)
      .filter((row: any) => row[2] === 'estimated' || row[2] === 'predicted')
      .map((row: any) => {
        const kpValue = parseFloat(row[1]);
        return {
          timeTag: new Date(row[0]),
          kpValue: kpValue,
          observed: row[2],
          noaaScale: mapKpToNoaaScale(kpValue)
        };
      });

    return processedData;
  } catch (error) {
    console.error('Error fetching Kp forecast data:', error);
    throw error;
  }
};


// Function to fetch and process alerts data
export const fetchAlertsData = async (): Promise<AlertsData[]> => {
  try {
    const response = await axios.get<AlertsData[]>(ALERTS_URL);
    return response.data;
  } catch (error) {
    console.error('Error fetching alerts data:', error);
    throw error;
  }
};

// Function to calculate solar wind propagation time from the L1 spacecraft to Earth
export const calculateSolarWindPropagationTime = (
  plasmaData: PlasmaData[],
  distanceKm: number = NOMINAL_L1_DISTANCE_KM
): number => {
  const recentData = plasmaData.slice(-1)[0];
  // Check if recentData exists and has a valid speed property
  if (!recentData || typeof recentData.speed !== 'number' || isNaN(recentData.speed) || recentData.speed === 0) {
    console.error('Invalid or missing plasma speed data:', recentData);
    throw new Error('Invalid plasma data');
  }
  // Calculate the propagation time in minutes
  return (distanceKm / recentData.speed / 60);
};

// Function to check if there's an active geomagnetic storm
export const checkForGeomagneticStorm = (kpData: KpIndexData[]): boolean => {
  // Check the most recent 4 entries
  const recentEntries = kpData.slice(-4);
  return recentEntries.some(entry => entry.kpValue >= 5);
};