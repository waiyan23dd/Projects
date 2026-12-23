import { normalizeList } from "../utils/normalizeList";
import { createSlice } from "@reduxjs/toolkit";

export function createLoadSlice(name, loadThunk, stateKey) {
    const slice = createSlice({
        name,
        initialState: { [stateKey]: [], loading: false, error: null },
        reducers: {
            clearError(state) { state.error = null; }
        },
        extraReducers(builder) {
            builder
                .addCase(loadThunk.pending, (state) => {
                    state.loading = true;
                    state.error = null;
                })
                .addCase(loadThunk.fulfilled, (state, action) => {
                    state.loading = false;
                    state[stateKey] = normalizeList(action.payload);
                })
                .addCase(loadThunk.rejected, (state, action) => {
                    state.loading = false;
                    state.error = action.payload || "Something went wrong";
                });
        }
    });
    return { reducer: slice.reducer, clearError: slice.actions.clearError };
}
