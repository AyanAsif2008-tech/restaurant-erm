export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const round3 = (n) => Math.round((Number(n) + Number.EPSILON) * 1000) / 1000;
export const sum = (list, pick) => round2(list.reduce((total, item) => total + pick(item), 0));
