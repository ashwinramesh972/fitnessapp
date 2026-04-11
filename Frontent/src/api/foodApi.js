import axiosClient from './axiosClient';

export const foodApi = {
  search: async (query) => {
    const response = await axiosClient.get(`/food/search?q=${encodeURIComponent(query)}`);
    return response.data.map(item => ({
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
    }));
  },

  getRecommendations: async () => {
    const response = await axiosClient.get('/food/recommend');
    const data = response.data;

    const mapMeal = (mealArray) => mealArray?.map(item => ({
      foodItemId:      item.food_item_id,
      name:            item.name,
      category:        item.category,
      notes:           item.notes,           // e.g. "4 whole eggs" — the recommended amount hint
      caloriesPer100g: item.calories_per_100g,
      proteinPer100g:  item.protein_per_100g,
      hasUnit:         item.has_unit,
      unitLabel:       item.unit_label,
      gramsPerUnit:    item.grams_per_unit,
    })) || [];

    return {
      meal1: mapMeal(data.meal_1),
      meal2: mapMeal(data.meal_2)
    };
  },

  logMeal: async (uiData) => {
    const payload = {
      meal_number: uiData.mealNumber,
      items: uiData.items.map(item => {
        const payloadItem = { food_item_id: item.foodItemId };
        if (item.units != null) {
          payloadItem.units = parseFloat(item.units);
        } else {
          payloadItem.grams = parseFloat(item.grams);
        }
        return payloadItem;
      })
    };
    const response = await axiosClient.post('/food/log', payload);
    return response.data;
  },

  getToday: async () => {
    const response = await axiosClient.get('/food/today');
    const data = response.data;

    return {
      // BUG FIX: was data.total_calories — lives under data.totals.calories
      totalCalories: data.totals?.calories || 0,
      totalProtein:  data.totals?.protein  || 0,
      totalCarbs:    data.totals?.carbs    || 0,
      totalFat:      data.totals?.fat      || 0,

      meals: data.meals?.map(meal => ({
        id:            meal.id,
        mealNumber:    meal.meal_number,
        loggedAt:      meal.logged_at,
        // Per-meal totals
        totalCalories: meal.totals?.calories || 0,
        totalProtein:  meal.totals?.protein  || 0,
        totalCarbs:    meal.totals?.carbs    || 0,
        totalFat:      meal.totals?.fat      || 0,
        items: meal.items?.map(item => ({
          id:       item.id,
          // BUG FIX: backend field is food_name, not name
          name:     item.food_name,
          grams:    item.grams,
          calories: item.calories,
          protein:  item.protein,
          carbs:    item.carbs,
          fat:      item.fat,
        })) || []
      })) || []
    };
  },

  deleteItem: async (itemId) => {
    const response = await axiosClient.delete(`/food/item/${itemId}`);
    return response.data;
  }
};