// Share the curb, ink accent and 24-unit emblem for each roadside sign.
export const encounters = [
  { move:"Beam", side:-1, accent:"#63e6ff", verge:2.96, hit:13, shape:"shield",
    icon:"M3 3H21V18H11L6 22V18H3Z M9 8C9 4 16 5 15 9L12 11V12 M12 15h.1" },
  { move:"Punch", side:1, accent:"#f7a1ff", verge:2.25, hit:29, shape:"flag",
    icon:"M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3Z M19 2V8M16 5H22" },
  { move:"Kick", side:1, accent:"#ff895b", verge:2.76, hit:37, shape:"arcade",
    icon:"M7 6L1 12L7 18M17 6L23 12L17 18M14 3L10 21" },
  { move:"Uppercut", side:-1, accent:"#82f3ca", verge:2.37, hit:50, shape:"flag",
    icon:"M3 21L6 13L17 2L22 7L11 18Z M14 5L19 10M6 13L11 18M15 21H22" },
  // Clear the tree on the right and the gateway at 62 m.
  { move:"Beam", side:-1, accent:"#aab5ff", verge:2.55, hit:58, shape:"shield",
    icon:"M21 6L16 11L13 8L18 3Q9 1 10 10L2 18L6 22L14 14Q23 15 21 6Z" },
  { move:"Sweep", side:-1, accent:"#ffcf47", verge:2.54, hit:75, shape:"arcade",
    icon:"M5 5H19V19H5Z M9 9H15V15H9Z M9 2V5M15 2V5M9 19V22M15 19V22M2 9H5M2 15H5M19 9H22M19 15H22" },
  { move:"Slam", side:-1, accent:"#ff765f", verge:2.18, hit:86, shape:"shield",
    icon:"M12 20C1 20 1 4 12 4C23 4 23 20 12 20Z M12 1V8M12 16V23M1 12H8M16 12H23" },
  { move:"Kick", side:1, accent:"#82d6ff", verge:2.56, hit:98, shape:"flag",
    icon:"M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9Z M12 12h.1" },
  { move:"Beam", side:-1, accent:"#d1f677", verge:2.9, hit:110, shape:"arcade",
    icon:"M2 5H8M16 5H22M5 5V11L10 14H14L19 11V5M8 19L10 14M16 19L14 14M9 10H15" },
] as const;

// Change the chapter only once the previous target has shattered.
export function encounterIndex(distance: number) {
  let i = 0;
  while (i < encounters.length && distance >= encounters[i].hit + 3) i++;
  return i;
}
