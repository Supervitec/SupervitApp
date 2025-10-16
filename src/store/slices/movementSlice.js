import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fetchMovements, saveMovement, updateMovement, deleteMovement } from '../../services/movementService';

// Estado inicial
const initialState = {
  movements: [],
  loading: false,
  error: null,
  // Puedes agregar otros estados como "Última actualización" o "Estado de sincronización"
  syncStatus: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
};

// Thunks para operaciones asincrónicas
export const fetchMovementsAsync = createAsyncThunk(
  'movement/fetchMovements',
  async (_, thunkAPI) => {
    try {
      const response = await fetchMovements();
      return response.data; // Asumiendo que la respuesta tiene una estructura con data
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

export const addMovementAsync = createAsyncThunk(
  'movement/addMovement',
  async (movementData, thunkAPI) => {
    try {
      const response = await saveMovement(movementData);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

export const updateMovementAsync = createAsyncThunk(
  'movement/updateMovement',
  async ({ id, updates }, thunkAPI) => {
    try {
      const response = await updateMovement(id, updates);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

export const deleteMovementAsync = createAsyncThunk(
  'movement/deleteMovement',
  async (id, thunkAPI) => {
    try {
      await deleteMovement(id);
      return id; // Devolver ID para remover localmente
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

// Crear el slice
const movementSlice = createSlice({
  name: 'movement',
  initialState,
  reducers: {
    // Aquí puedes poner reducers síncronos si necesitas
    resetMovements: (state) => {
      state.movements = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchMovements
      .addCase(fetchMovementsAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMovementsAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.movements = action.payload; // Asumiendo array de movimientos
      })
      .addCase(fetchMovementsAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // addMovement
      .addCase(addMovementAsync.pending, (state) => {
        state.loading = true;
      })
      .addCase(addMovementAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.movements.push(action.payload);
      })
      .addCase(addMovementAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // updateMovement
      .addCase(updateMovementAsync.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateMovementAsync.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.movements.findIndex(m => m._id === action.payload._id);
        if (index !== -1) {
          state.movements[index] = action.payload;
        }
      })
      .addCase(updateMovementAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // deleteMovement
      .addCase(deleteMovementAsync.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteMovementAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.movements = state.movements.filter(m => m._id !== action.payload);
      })
      .addCase(deleteMovementAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

// Exportar los reducers y acciones
export const { resetMovements } = movementSlice.actions;
export default movementSlice.reducer;
