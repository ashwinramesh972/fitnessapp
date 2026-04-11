export const getFitosDay = (date = new Date()) => {
  const jsDay = date.getDay(); 
  // Convert JS (Sun=0, Mon=1...Sat=6) 
  // to Fitos (Mon=0, Tue=1...Sun=6)
  return jsDay === 0 ? 6 : jsDay - 1;
};