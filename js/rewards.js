// Edit only the text between quotes.
export const intro = "[INTRODUCTION MESSAGE PLACEHOLDER]";
const make = (place, n) => Array.from({length:n}, (_, i) => {
  const num = String(i+1).padStart(2,"0");
  return { id:`${place}-${num}`, title:"A little discovery", type:"letter",
           message:`[${place.toUpperCase()} STAR ${num} MESSAGE]` };
});
// To personalise one star, replace make(...) with your own list of {id,title,type,message}.
export const rewards = { space: make("space", 8) };
