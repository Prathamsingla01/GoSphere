import { describe, it, expect } from 'vitest';
import travelReducer, {
    saveTrip,
    removeTrip,
    clearSavedTrips,
} from './travelSlice.js';

const sampleTrain = {
    id: 'train-1',
    name: 'Vande Bharat Express',
    mode: 'Train',
    from: 'Delhi',
    to: 'Chandigarh',
    price: 850,
};

const sampleFlight = {
    id: 'flight-1',
    name: 'IndiGo (6E 234)',
    mode: 'Flight',
    from: 'Delhi',
    to: 'Mumbai',
    price: 4299,
};

describe('travelSlice reducer', () => {
    it('returns the initial state with an empty savedTrips array', () => {
        const state = travelReducer(undefined, { type: 'unknown' });
        expect(state).toEqual({ savedTrips: [] });
    });

    it('saves a new trip to savedTrips', () => {
        const initialState = { savedTrips: [] };
        const nextState = travelReducer(initialState, saveTrip(sampleTrain));

        expect(nextState.savedTrips).toHaveLength(1);
        expect(nextState.savedTrips[0]).toEqual(sampleTrain);
    });

    it('saves multiple distinct trips', () => {
        const afterFirst = travelReducer({ savedTrips: [] }, saveTrip(sampleTrain));
        const afterSecond = travelReducer(afterFirst, saveTrip(sampleFlight));

        expect(afterSecond.savedTrips).toHaveLength(2);
        expect(afterSecond.savedTrips).toEqual([sampleTrain, sampleFlight]);
    });

    it('prevents saving duplicate trips with the same id', () => {
        const initialState = { savedTrips: [sampleTrain] };
        const duplicateTrain = { ...sampleTrain, price: 999 };
        const nextState = travelReducer(initialState, saveTrip(duplicateTrain));

        expect(nextState.savedTrips).toHaveLength(1);
        expect(nextState.savedTrips[0]).toEqual(sampleTrain);
    });

    it('removes an existing saved trip by id', () => {
        const initialState = { savedTrips: [sampleTrain, sampleFlight] };
        const nextState = travelReducer(initialState, removeTrip('train-1'));

        expect(nextState.savedTrips).toHaveLength(1);
        expect(nextState.savedTrips).toEqual([sampleFlight]);
    });

    it('keeps savedTrips unchanged when removing a trip id that does not exist', () => {
        const initialState = { savedTrips: [sampleTrain] };
        const nextState = travelReducer(initialState, removeTrip('bus-999'));

        expect(nextState.savedTrips).toEqual([sampleTrain]);
    });

    it('clears all saved trips', () => {
        const initialState = { savedTrips: [sampleTrain, sampleFlight] };
        const nextState = travelReducer(initialState, clearSavedTrips());

        expect(nextState.savedTrips).toEqual([]);
    });
});