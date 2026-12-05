// src/hooks/useNoaaMagData.js
import { useState, useEffect, useCallback } from 'react';
import { fetchL1Distance, fetchMagData, fetchPlasmaData, MagData, PlasmaData } from '../api/noaaApi';

const MAX_DATA_POINTS = 1000; // Limit the maximum number of data points

export function useNoaaMagData() {
    const [data, setData] = useState<MagData[] | null>(null);
    const [plasmaData, setPlasmaData] = useState<PlasmaData[] | null>(null);
    const [l1DistanceKm, setL1DistanceKm] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        try {
            const data = await fetchMagData();
            // Only keep the most recent MAX_DATA_POINTS
            const limitedData = data.slice(-MAX_DATA_POINTS);
            setData(limitedData);
            setError(null);
        } catch (error) {
            console.error('Error fetching NOAA magnetic field data:', error);
            setError('Failed to fetch data');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;

        const fetchAndUpdate = async () => {
            if (isMounted) {
                setIsLoading(true);
                await fetchData();
                // The plasma feed is separate: its failure must not take the magnetic charts down
                fetchPlasmaData()
                    .then(plasma => {
                        if (isMounted) {
                            setPlasmaData(plasma.slice(-MAX_DATA_POINTS));
                        }
                    })
                    .catch(error => console.error('Error fetching NOAA plasma data:', error));
                // Without a position the charts fall back to the nominal L1 distance
                fetchL1Distance()
                    .then(distance => {
                        if (isMounted) {
                            setL1DistanceKm(distance);
                        }
                    })
                    .catch(error => {
                        console.error('Error fetching NOAA ephemeris data:', error);
                        if (isMounted) {
                            setL1DistanceKm(null);
                        }
                    });
            }
        };

        fetchAndUpdate();

        // Set up a refresh interval - every 5 minutes
        const intervalId = setInterval(fetchAndUpdate, 5 * 60 * 1000);

        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };
    }, [fetchData]);

    return { data, plasmaData, l1DistanceKm, isLoading, error, refetch: fetchData };
}