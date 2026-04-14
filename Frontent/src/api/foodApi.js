// src/api/foodApi.js
import axiosClient from './axiosClient';

export const foodApi = {
  search: async (query) => {
    const response = await axiosClient.get(`/food/search?q=${encodeURIComponent(query)}`);
    return response.data.map(_mapFoodItem);
  },

  getRecommendations: async () => {
    const response = await axiosClient.get('/food/recommend');
    const data = response.data;
    const mapMeal = (arr) => arr?.map(item => ({
      foodItemId:      item.food_item_id,
      name:            item.name,
      category:        item.category,
      notes:           item.notes,
      caloriesPer100g: item.calories_per_100g,
      proteinPer100g:  item.protein_per_100g,
      hasUnit:         item.has_unit,
      unitLabel:       item.unit_label,
      gramsPerUnit:    item.grams_per_unit,
    })) || [];
    return { meal1: mapMeal(data.meal_1), meal2: mapMeal(data.meal_2) };
  },

  logMeal: async (uiData) => {
    const payload = {
      meal_number: uiData.mealNumber,
      meal_label:  uiData.mealLabel || null,
      items: uiData.items.map(item => {
        const p = { food_item_id: item.foodItemId };
        if (item.units != null) p.units = parseFloat(item.units);
        else                    p.grams = parseFloat(item.grams);
        return p;
      }),
    };
    const response = await axiosClient.post('/food/log', payload);
    return response.data;
  },

  getToday: async () => {
    const response = await axiosClient.get('/food/today');
    const data = response.data;
    return {
      totalCalories: data.totals?.calories || 0,
      totalProtein:  data.totals?.protein  || 0,
      totalCarbs:    data.totals?.carbs    || 0,
      totalFat:      data.totals?.fat      || 0,
      meals: data.meals?.map(meal => ({
        id:            meal.id,
        mealNumber:    meal.meal_number,
        mealLabel:     meal.meal_label || `Meal ${meal.meal_number}`,
        loggedAt:      meal.logged_at,
        totalCalories: meal.totals?.calories || 0,
        totalProtein:  meal.totals?.protein  || 0,
        totalCarbs:    meal.totals?.carbs    || 0,
        totalFat:      meal.totals?.fat      || 0,
        items: meal.items?.map(item => ({
          id:       item.id,
          name:     item.food_name,
          grams:    item.grams,
          calories: item.calories,
          protein:  item.protein,
          carbs:    item.carbs,
          fat:      item.fat,
        })) || [],
      })) || [],
    };
  },

  deleteItem: async (itemId) => {
    const response = await axiosClient.delete(`/food/item/${itemId}`);
    return response.data;
  },

  // ── Phase 2: Custom foods ──────────────────────────────────────────────────

  getCustomFoods: async () => {
    const response = await axiosClient.get('/food/custom');
    return response.data.map(_mapFoodItem);
  },

  addCustomFood: async (data) => {
    /**
     * data: {
     *   name: string,
     *   caloriesPer100g: number,
     *   proteinPer100g?: number,
     *   carbsPer100g?: number,
     *   fatPer100g?: number,
     *   servingGrams?: number   <- optional default serving size
     * }
     */
    const payload = {
      name:              data.name,
      calories_per_100g: parseFloat(data.caloriesPer100g),
      protein_per_100g:  data.proteinPer100g  != null ? parseFloat(data.proteinPer100g)  : null,
      carbs_per_100g:    data.carbsPer100g    != null ? parseFloat(data.carbsPer100g)    : null,
      fat_per_100g:      data.fatPer100g      != null ? parseFloat(data.fatPer100g)      : null,
      serving_grams:     data.servingGrams    != null ? parseFloat(data.servingGrams)    : null,
    };
    const response = await axiosClient.post('/food/custom', payload);
    return response.data;
  },

  deleteCustomFood: async (foodId) => {
    const response = await axiosClient.delete(`/food/custom/${foodId}`);
    return response.data;
  },
};

// ── Private mapper ────────────────────────────────────────────────────────────

const _mapFoodItem = (item) => ({
  id:              item.id,
  name:            item.name,
  category:        item.category,
  caloriesPer100g: item.calories_per_100g,
  proteinPer100g:  item.protein_per_100g,
  carbsPer100g:    item.carbs_per_100g,
  fatPer100g:      item.fat_per_100g,
  hasUnit:         item.has_unit,
  unitLabel:       item.unit_label,
  gramsPerUnit:    item.grams_per_unit,
  isCustom:        item.is_custom ?? false,
});