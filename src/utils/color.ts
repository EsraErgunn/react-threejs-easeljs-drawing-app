// Curated palette that stays legible on the paper canvas and doesn't clash
// with the accent blue -- instead of fully random hex, which produced
// neon/garish combinations.
export const palette = [
  '#2F5D9F', // blueprint blue
  '#3E7CB1', // sky blue
  '#4E8098', // teal
  '#5B8A72', // sage green
  '#7C9070', // olive
  '#8A6FB0', // muted plum
  '#B1673B', // terracotta
  '#C97B4A', // warm ochre
  '#A6532E', // rust
  '#6B7A99', // slate blue
]

export const getRandomColor = () => palette[Math.floor(Math.random() * palette.length)]