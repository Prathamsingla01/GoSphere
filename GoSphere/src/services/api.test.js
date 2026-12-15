import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchTrains, fetchFlights, fetchBuses, resolveApiUrl } from './api.js';

describe('GoSphere API service', () => {
    let mockFetch;

    beforeEach(() => {
        mockFetch = vi.fn();
        vi.stubGlobal('fetch', mockFetch);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('fetchTrains() calls /trains and returns parsed train data', async () => {
        const sampleTrains = [{ id: 1, name: 'Vande Bharat Express', price: 850 }];
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: vi.fn().mockResolvedValueOnce(sampleTrains),
        });

        const result = await fetchTrains();

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(mockFetch).toHaveBeenCalledWith('http://localhost:3001/trains', {
            signal: undefined,
        });
        expect(result).toEqual(sampleTrains);
    });

    it('fetchFlights() calls /flights and returns parsed flight data', async () => {
        const sampleFlights = [{ id: 1, airline: 'IndiGo', flightNumber: '6E 234', price: 4299 }];
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: vi.fn().mockResolvedValueOnce(sampleFlights),
        });

        const result = await fetchFlights();

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(mockFetch).toHaveBeenCalledWith('http://localhost:3001/flights', {
            signal: undefined,
        });
        expect(result).toEqual(sampleFlights);
    });

    it('fetchBuses() calls /buses and returns parsed bus data', async () => {
        const sampleBuses = [{ id: 1, operator: 'Volvo Multi-Axle', type: 'Sleeper', price: 1200 }];
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: vi.fn().mockResolvedValueOnce(sampleBuses),
        });

        const result = await fetchBuses();

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(mockFetch).toHaveBeenCalledWith('http://localhost:3001/buses', {
            signal: undefined,
        });
        expect(result).toEqual(sampleBuses);
    });

    it('throws an error on a 500 HTTP response without parsing JSON', async () => {
        const mockJson = vi.fn();
        mockFetch.mockResolvedValueOnce({
            ok: false,
            status: 500,
            statusText: 'Internal Server Error',
            json: mockJson,
        });

        await expect(fetchTrains()).rejects.toThrow(
            'API request failed (500: Internal Server Error).'
        );
        expect(mockJson).not.toHaveBeenCalled();
    });

    it('throws an error on a 404 HTTP response even when statusText is empty', async () => {
        const mockJson = vi.fn();
        mockFetch.mockResolvedValueOnce({
            ok: false,
            status: 404,
            statusText: '',
            json: mockJson,
        });

        await expect(fetchFlights()).rejects.toThrow('API request failed (404).');
        expect(mockJson).not.toHaveBeenCalled();
    });

    it('propagates network errors when fetch rejects', async () => {
        mockFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

        await expect(fetchBuses()).rejects.toThrow('Failed to fetch');
    });

    it('passes AbortController signal and rethrows AbortError when aborted', async () => {
        const controller = new AbortController();
        const abortError = new DOMException('The operation was aborted.', 'AbortError');
        mockFetch.mockRejectedValueOnce(abortError);

        controller.abort();

        await expect(fetchTrains(controller.signal)).rejects.toMatchObject({
            name: 'AbortError',
        });
        expect(mockFetch).toHaveBeenCalledWith('http://localhost:3001/trains', {
            signal: controller.signal,
        });
    });

    it('resolves local JSON Server URL in development when VITE_API_BASE_URL is unset', () => {
        expect(resolveApiUrl('trains', { PROD: false, VITE_API_BASE_URL: '' })).toBe(
            'http://localhost:3001/trains'
        );
    });

    it('resolves static JSON fallback URLs in production when VITE_API_BASE_URL is unset', () => {
        expect(resolveApiUrl('trains', { PROD: true, VITE_API_BASE_URL: '' })).toBe(
            '/data/trains.json'
        );
        expect(resolveApiUrl('flights', { PROD: true })).toBe('/data/flights.json');
        expect(resolveApiUrl('buses', { PROD: true })).toBe('/data/buses.json');
    });

    it('uses configured VITE_API_BASE_URL and strips trailing slashes', async () => {
        vi.stubEnv('VITE_API_BASE_URL', 'https://api.gosphere.example/');
        const sampleTrains = [{ id: 1, name: 'Vande Bharat Express', price: 850 }];
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: vi.fn().mockResolvedValueOnce(sampleTrains),
        });

        try {
            const result = await fetchTrains();
            expect(mockFetch).toHaveBeenCalledWith('https://api.gosphere.example/trains', {
                signal: undefined,
            });
            expect(result).toEqual(sampleTrains);
        } finally {
            vi.unstubAllEnvs();
        }
    });
});