// The seven rival drivers of the Salt Road cup. Each has a name, a car with
// its own colours, and a driving personality: base pace, how late they brake,
// how wide they run, and how hard they defend a place.

export const RIVALS = [
  { name: 'Mara Voss', pace: 0.985, brake: 1.04, width: 0.4, defend: 0.7, body: '#2e6f4e', trim: '#eaf5ec', shape: 'dart' },
  { name: 'Ilya Petrov', pace: 0.975, brake: 1.0, width: -0.5, defend: 0.5, body: '#31517d', trim: '#e8eef7', shape: 'hauler' },
  { name: 'Sana Qureshi', pace: 0.968, brake: 1.08, width: 0.8, defend: 0.4, body: '#b03a5b', trim: '#fbe9ef', shape: 'trike' },
  { name: 'Tomás Ribeiro', pace: 0.958, brake: 0.96, width: -0.9, defend: 0.6, body: '#c96a1e', trim: '#fdf0dd', shape: 'buggy' },
  { name: 'Yuki Tanaka', pace: 0.95, brake: 1.1, width: 0.2, defend: 0.35, body: '#e5e0d5', trim: '#b03a2e', shape: 'dart' },
  { name: 'Omar Haddad', pace: 0.94, brake: 0.92, width: 1.1, defend: 0.8, body: '#4a4e57', trim: '#f2c94c', shape: 'hauler' },
  { name: 'Lena Fischer', pace: 0.93, brake: 1.02, width: -0.3, defend: 0.3, body: '#6b8e23', trim: '#f4f8e8', shape: 'buggy' },
];

// Cup points for finishing positions 1..8.
export const CUP_POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
