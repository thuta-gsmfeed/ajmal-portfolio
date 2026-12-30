/* Interactive demo adapted from the HTML supplied by the user. */
/* eslint-disable */
import { demoTime, followPlayhead, captionPose } from './scroll-progress.mjs';

export function mountProjectmix(container) {
const controller = new AbortController();
const frames = new Set();
let disposed = false;
const requestAnimationFrame = callback => {
  if (disposed) return 0;
  const id = window.requestAnimationFrame(time => { frames.delete(id); if (!disposed) callback(time); });
  frames.add(id);
  return id;
};

/* ---------- 1. the demo: makeDemo(root) draws the app and returns seek(seconds) ---------- */
const LOGO="data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPHN2ZyBpZD0iTGF5ZXJfMSIgZGF0YS1uYW1lPSJMYXllciAxIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2ZXJzaW9uPSIxLjEiIHZpZXdCb3g9IjAgMCA1MjIuMSAxMDYiPgogIDxkZWZzPgogICAgPHN0eWxlPgogICAgICAuY2xzLTEgewogICAgICAgIGZpbGw6IHVybCgjbGluZWFyLWdyYWRpZW50KTsKICAgICAgfQoKICAgICAgLmNscy0xLCAuY2xzLTIsIC5jbHMtMywgLmNscy00LCAuY2xzLTUgewogICAgICAgIHN0cm9rZS13aWR0aDogMHB4OwogICAgICB9CgogICAgICAuY2xzLTIgewogICAgICAgIGZpbGw6ICMwMDA7CiAgICAgIH0KCiAgICAgIC5jbHMtMyB7CiAgICAgICAgZmlsbDogdXJsKCNsaW5lYXItZ3JhZGllbnQtNCk7CiAgICAgIH0KCiAgICAgIC5jbHMtNCB7CiAgICAgICAgZmlsbDogdXJsKCNsaW5lYXItZ3JhZGllbnQtMik7CiAgICAgIH0KCiAgICAgIC5jbHMtNSB7CiAgICAgICAgZmlsbDogdXJsKCNsaW5lYXItZ3JhZGllbnQtMyk7CiAgICAgIH0KICAgIDwvc3R5bGU+CiAgICA8bGluZWFyR3JhZGllbnQgaWQ9ImxpbmVhci1ncmFkaWVudCIgeDE9IjQzLjQiIHkxPSI4Ny4yIiB4Mj0iMTYuNiIgeTI9IjQyLjkiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAxMDUuOSkgc2NhbGUoMSAtMSkiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KICAgICAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZTY0MDgyIi8+CiAgICAgIDxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iI2FiMjI1OSIvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ibGluZWFyLWdyYWRpZW50LTIiIHgxPSIxMDkuOSIgeTE9IjY0LjkiIHgyPSI0Mi43IiB5Mj0iLTIuMyIgZ3JhZGllbnRUcmFuc2Zvcm09InRyYW5zbGF0ZSgwIDEwNS45KSBzY2FsZSgxIC0xKSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPgogICAgICA8c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiMxOTQ5NjEiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIuMyIgc3RvcC1jb2xvcj0iIzMwNzE5MiIvPgogICAgICA8c3RvcCBvZmZzZXQ9Ii44IiBzdG9wLWNvbG9yPSIjNTViMmUwIi8+CiAgICAgIDxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzY0Y2NmZiIvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ibGluZWFyLWdyYWRpZW50LTMiIHgxPSI5LjIiIHkxPSI0OS42IiB4Mj0iNjIuMSIgeTI9IjEwLjkiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAxMDUuOSkgc2NhbGUoMSAtMSkiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KICAgICAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmZhYTI3Ii8+CiAgICAgIDxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iI2U5NDI0NyIvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ibGluZWFyLWdyYWRpZW50LTQiIHgxPSIxMDAuOCIgeTE9IjUwLjIiIHgyPSI0OC44IiB5Mj0iMTAyLjMiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAxMDUuOSkgc2NhbGUoMSAtMSkiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj4KICAgICAgPHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjOTU2ZmQxIi8+CiAgICAgIDxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzNlMmU1NyIvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICA8L2RlZnM+CiAgPGc+CiAgICA8Zz4KICAgICAgPHBhdGggY2xhc3M9ImNscy0yIiBkPSJNNTIyLjEsMjEuNmMwLDMuMS0yLjMsNS40LTUuMSw1LjMtMi43LDAtNC45LTIuMy00LjktNXMyLjItNC44LDQuNi00LjljMS41LDAsMi44LjQsMy45LDEuNSwxLDEsMS40LDIuMiwxLjUsMy4yaDBaTTUyMS4zLDIyYzAtMi4yLTEuOC00LjItNC4yLTQuMnMtNC4zLDEuOS00LjMsNC4yLDEuOSw0LjMsNC4yLDQuMyw0LjMtMS45LDQuMy00LjNaIi8+CiAgICAgIDxwYXRoIGNsYXNzPSJjbHMtMiIgZD0iTTUxNS4zLDE5LjRoMi4xYy4zLDAsLjcsMCwxLC4yLjUuMi44LjUuOSwxLjF2LjljMCwuNS0uNS45LTEsMWgwYy40LjYuOSwxLjIsMS4zLDEuOGgtMWMtLjQtLjUtLjctMS0xLjEtMS42aC0xLjF2MS43aC0uOXYtNWgtLjJaTTUxNi4xLDIyaDEuNmMuMywwLC41LS4yLjYtLjV2LS43YzAtLjItLjItLjQtLjQtLjRoLTEuOHYxLjgtLjJaIi8+CiAgICA8L2c+CiAgICA8cGF0aCBjbGFzcz0iY2xzLTIiIGQ9Ik00NjMuMyw2OS44di4zYzAsMS45LDEuNSwzLjQsMy40LDMuNGgwYzEuOSwwLDMuNC0xLjUsMy40LTMuM3YtMzQuMmMwLTEuOS0xLjUtMy40LTMuNC0zLjRoMGMtMS45LDAtMy40LDEuNS0zLjQsMy40djMxIi8+CiAgICA8cGF0aCBjbGFzcz0iY2xzLTIiIGQ9Ik00NTIsMzUuOGMtMi43LTIuMi02LjQtMy4zLTExLTMuM3MtNS40LjQtNy42LDEuM2MtMi4yLjktNC4xLDItNS42LDMuMy0xLS44LTQuMi0yLjYtNS0yLjloMGMtLjMsMC0uNi0uMy0xLS40LTIuMi0uOS00LjgtMS4zLTcuNi0xLjMtNC42LDAtOC4zLDEuMS0xMSwzLjNzLTQuMSw1LjYtNC4xLDEwLjJ2MjQuMmMwLDEuOCwxLjUsMy4zLDMuNCwzLjNoMGMxLjksMCwzLjQtMS41LDMuNC0zLjR2LTIzLjhjMC0yLjguNy00LjksMi4zLTYuMiwxLjYtMS4zLDMuNy0yLDYuNC0yczMuOC40LDUuNSwxLjFjMi41LDEuMSwzLjksMy43LDMuOSw2LjVoMHYyNC4yaDBjMCwyLDEuNSwzLjUsMy40LDMuNWgwYzEuOSwwLDMuNC0xLjUsMy40LTMuNGgwdi0yNC40aDBjMC0yLjgsMS40LTUuNCwzLjktNi41LDEuNy0uNywzLjYtMS4xLDUuNS0xLjEsMi43LDAsNC44LjcsNi40LDJzMi40LDMuNCwyLjQsNi4ydjIzLjhjMCwxLjksMS41LDMuNCwzLjQsMy40aDBjMS45LDAsMy40LTEuNSwzLjQtMy4zdi0yNC4yYzAtNC42LTEuMy04LTQuMS0xMC4yaC4zWiIvPgogICAgPHBhdGggY2xhc3M9ImNscy0yIiBkPSJNNTExLjIsNjcuN2wtMS45LTIuMi0xMC4xLTEyLjQsMTIuMS0xNC45YzEuMi0xLjUsMS0zLjYtLjQtNC44LTEuNS0xLjItMy42LTEtNC44LjVsLTExLjMsMTMuOC0xMS4zLTEzLjhjLTEuMi0xLjUtMy40LTEuNy00LjgtLjUtMS41LDEuMi0xLjcsMy40LS40LDQuOGwxMi4xLDE0LjktMTAuMSwxMi40LTEuOSwyLjItLjIuMmMtMS4yLDEuNC0xLDMuNi41LDQuOGgwYzEuNCwxLjIsMy41LDEsNC43LS40bDExLjMtMTMuOSwxMS4zLDEzLjljMS4yLDEuNCwzLjMsMS42LDQuNy40aDBjMS40LTEuMiwxLjctMy40LjUtNC44bC0uMi0uMmguMloiLz4KICAgIDxwYXRoIGNsYXNzPSJjbHMtMiIgZD0iTTM2Mi4yLDY2LjFjLS4zLS41LS45LS45LTEuNC0xLjEtLjEsMC0uMywwLS40LDBoLS4yYy0uNywwLTEuMywwLTIsLjRoMGwtLjkuN2MtMiwxLjMtNC4yLDEuOS02LjYsMS45aDBjLTEuOSwwLTMuNy0uMy01LjQtMS0xLjctLjctMy4xLTEuNi00LjMtMi45LTEuMi0xLjMtMi4xLTIuOS0yLjgtNC44LS43LTEuOS0xLTQuMS0xLTYuNXMuNC00LjYsMS02LjVjLjctMS45LDEuNi0zLjUsMi44LTQuOCwxLjItMS4zLDIuNi0yLjIsNC4zLTIuOSwxLjctLjcsMy41LTEsNS40LTFoMGMyLjMsMCw0LjYuNyw2LjYsMS45bC45LjZoMGMuNi40LDEuMy41LDIsLjQuMiwwLC40LDAsLjctLjIuNi0uMiwxLjEtLjYsMS40LTEuMWgwYy4zLS41LjQtMSwuNC0xLjV2LS4yYzAtLjctLjMtMS4zLS44LTJoMGMtLjYtLjctMS40LTEuNC0yLjUtMS45LS4zLS4yLS43LS4zLTEuMS0uNS0uOC0uMy0xLjgtLjctMi44LS45LS42LS4xLTEuMi0uMi0xLjgtLjMtMS0uMS0yLS4yLTMuMS0uMi0yLjgsMC01LjQuNC03LjksMS4zLTIuNS45LTQuNiwyLjItNi41LDQtMS44LDEuOC0zLjMsMy45LTQuNCw2LjVzLTEuNiw1LjYtMS42LDloMGMwLDMuNS42LDYuNSwxLjYsOS4xLDEuMSwyLjYsMi42LDQuOCw0LjQsNi41LDEuOCwxLjgsNCwzLjEsNi41LDQsMS4yLjQsMi41LjgsMy44LDFzMi43LjMsNC4xLjMsMi4xLDAsMy0uMmMuNiwwLDEuMy0uMiwxLjgtLjMsMS4xLS4yLDItLjUsMi44LS45LjQsMCwuNy0uMywxLjEtLjUsMS4xLS42LDEuOS0xLjIsMi41LTEuOWgwYy41LS42LjgtMS4zLjgtMnYtLjJjMC0uNS0uMS0xLS40LTEuNGgwdi4yWiIvPgogICAgPHBhdGggY2xhc3M9ImNscy0yIiBkPSJNMTg1LDQzLjJjLTEuMS0yLjYtMi41LTQuOC00LjMtNi41cy0zLjktMi45LTYuNC0zLjctNS4xLTEuMi03LjktMS4yLTUuMi40LTcuMywxLjFjLTIuMS43LTQsMS41LTUuNSwyLjQtMS4zLjctMi4xLDEuNS0yLjUsMi4xLS40LjctLjYsMS42LS42LDIuN3Y0MC40aDB2NS42YzAsMS45LDEuNSwzLjQsMy40LDMuNGgwYzEuOSwwLDMuNC0xLjUsMy40LTMuM3YtMTVjMS4xLjYsMi42LDEuMiw0LjQsMS42LDEuOC41LDMuNi43LDUuNi43czUuNC0uNCw3LjctMS4zYzIuNC0uOSw0LjQtMi4yLDYuMS0zLjksMS43LTEuNywzLTMuOSw0LTYuNS45LTIuNiwxLjQtNS43LDEuNC05LjJzLS41LTYuOC0xLjYtOS40aC4xWk0xNzYsNjQuMmMtMi40LDIuNC01LjYsMy42LTkuNiwzLjZzLTMuNy0uMy01LjItLjgtMi44LTEuMi0zLjgtMnYtMjUuMmMxLjEtLjYsMi40LTEuMiwzLjgtMS43czMuMi0uOCw1LjItLjgsMy40LjMsNSwuOCwzLDEuNCw0LjIsMi42YzEuMiwxLjIsMi4yLDIuOCwyLjksNC43czEuMSw0LjMsMS4xLDcuMWMwLDUuNC0xLjIsOS4yLTMuNiwxMS43aDBaIi8+CiAgICA8cGF0aCBjbGFzcz0iY2xzLTIiIGQ9Ik0yNjIuNiw1Mi42YzAsMy4yLS41LDYuMS0xLjQsOC42LS45LDIuNi0yLjIsNC44LTMuOSw2LjYtMS43LDEuOC0zLjcsMy4yLTYuMSw0LjItMi40LDEtNS4xLDEuNS04LDEuNXMtNS42LS41LTgtMS41LTQuNC0yLjQtNi4yLTQuMmMtMS43LTEuOC0zLTQtMy45LTYuNnMtMS40LTUuNC0xLjQtOC42LjUtNi4xLDEuNC04LjZjLjktMi42LDIuMy00LjgsNC02LjZzMy44LTMuMiw2LjItNC4yLDUtMS41LDcuOS0xLjUsNS42LjUsOCwxLjUsNC40LDIuNCw2LjEsNC4yLDMsNCwzLjksNi42LDEuNCw1LjQsMS40LDguNlpNMjQzLjIsMzcuNGMtMy45LDAtNi45LDEuMy05LjEsNC0yLjIsMi43LTMuMyw2LjQtMy4zLDExLjJzMS4xLDguNiwzLjMsMTEuMiw1LjMsNCw5LjIsNCw3LTEuMyw5LjEtNGMyLjItMi43LDMuMi02LjQsMy4yLTExLjJzLTEuMS04LjUtMy4zLTExLjItNS4yLTQtOS4xLTRoMFoiLz4KICAgIDxwYXRoIGNsYXNzPSJjbHMtMiIgZD0iTTMyMS44LDUyYy42LS41LjktMS40LjktMi43LDAtMi42LS40LTQuOS0xLjMtNy4xLS45LTIuMS0yLjEtNC0zLjctNS42cy0zLjQtMi44LTUuNi0zLjZjLTIuMi0uOS00LjUtMS4zLTcuMS0xLjNzLTUuMy41LTcuNiwxLjRjLTIuMy45LTQuMywyLjMtNiw0LjFzLTMsMy45LTMuOSw2LjVjLS45LDIuNS0xLjQsNS40LTEuNCw4LjcsMCw2LjksMS45LDEyLjEsNS44LDE1LjcsMy44LDMuNiw5LjEsNS40LDE1LjcsNS40cy41LDAsLjcsMGguNmMxLjEsMCwyLjEsMCwzLS4yLjYsMCwxLjMtLjIsMS44LS4zLDEuMS0uMiwyLS41LDIuOC0uOS40LDAsLjctLjMsMS4xLS41LDEuMS0uNiwxLjktMS4yLDIuNS0xLjloMGMuNS0uNi44LTEuMy44LTJ2LS4yYzAtLjUtLjEtMS0uNC0xLjRoMGMtLjMtLjYtLjktLjktMS40LTEuMS0uMSwwLS4zLDAtLjQsMGgtLjJjLS43LDAtMS4zLDAtMiwuNGgwbC0uOS43Yy0xLjQuOS0zLjMsMS41LTUuMSwxLjgtLjcsMC0xLjMuMi0yLC4yaC0uMy4xLS40Yy02LjksMC0xMS40LTIuNi0xMy42LTcuOS0uNC0xLS44LTIuMS0xLjEtMy4zbDI2LjMtMy43YzEsMCwxLjgtLjQsMi40LTFoMFpNMjkyLjcsNTEuNGMuMS00LjUsMS4zLTgsMy42LTEwLjQsMi4zLTIuNCw1LjItMy42LDguNi0zLjZzNi4xLDEsOCwzLDMsNC42LDMuMyw3LjdsLTIzLjUsMy4yaDBaIi8+CiAgICA8cGF0aCBjbGFzcz0iY2xzLTIiIGQ9Ik0yMTguNywzNS4yaDBjLS4yLS43LS42LTEuMy0xLjMtMS44aDBjLTItMS41LTQuNy0xLjYtNy4xLTEuNS0yLjksMC01LjcuNi04LjUsMS41LTEuNi41LTMuMiwxLjItNC43LDIuMS0xLjEuNy0yLDEuNS0yLjQsMi4zLS4zLjUtLjUsMS0uNiwxLjcsMCwuNC0uMS45LS4xLDEuNHYyOWgwdi4zYzAsMS45LDEuNSwzLjQsMy40LDMuNHMyLjYtLjksMy4xLTIuMWMuMi0uNC4zLS44LjMtMS4ydi0yOS45YzEuNC0uOCwyLjktMS4zLDQuNS0xLjhzMS44LS41LDIuNy0uNiwxLjksMCwyLjksMCwyLjEsMCwzLjEuNWwxLjEuNGguMWMuNy4yLDEuNC4yLDIsMCwuMiwwLC40LS4yLjYtLjMuNS0uMy45LS44LDEuMS0xLjUuMi0uNS4xLTEsMC0xLjVsLS4yLS40WiIvPgogICAgPGc+CiAgICAgIDxwYXRoIGNsYXNzPSJjbHMtMiIgZD0iTTM4OC4xLDcyLjhoMFoiLz4KICAgICAgPHBhdGggY2xhc3M9ImNscy0yIiBkPSJNMzkxLjUsNjguNGMtLjItLjUtLjYtLjktMS4xLTEuMi0uMSwwLS4yLDAtLjMtLjJoLS4yYy0uNCwwLS45LS4yLTEuMywwLS40LDAtLjguMy0xLjIuNS0uOS4zLTEuOC41LTIuOC41LTEuNywwLTMuNSwwLTUtLjktLjMtLjItLjYtLjMtLjktLjUtMS4zLS45LTEuOS0yLjUtMS45LTQuOHYtMjIuMmgxMS45YzEsMCwxLjctLjUsMi4zLTEuMi4zLS41LjYtMSwuNi0xLjYsMC0xLjUtMS4yLTIuOC0yLjgtMi44aC0xMnYtMi41aDB2LTcuMWMwLTEuOS0xLjUtMy4zLTMuNC0zLjNzLTMuNCwxLjctMy40LDMuNnYzNy42YzAsNC4xLDEuMiw3LDMuNyw4LjguNi40LDEuMi44LDEuOSwxLjEuMywwLC42LjMsMSwuNGguMmMxLjkuNyw0LjEsMS4xLDYuNywxLjFoMS4yYy41LDAsMS4xLDAsMS42LS4yLjMsMCwuNywwLDEtLjIuMywwLC43LDAsMS0uMy41LS4yLjktLjMsMS4zLS42LjEsMCwuMy0uMi40LS4yaDBjLjItLjIuNS0uMy43LS41aDBjLjUtLjUuOS0xLDEtMS42aDBjMC0uNSwwLTEtLjItMS40di0uM1oiLz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8cGF0aCBjbGFzcz0iY2xzLTIiIGQ9Ik0yNzUuMSwyNC43YzEuMywwLDIuNC0uNCwzLjItMS4yLjgtLjgsMS4yLTEuOCwxLjItM3MtLjQtMi4yLTEuMi0zYy0uOC0uOC0xLjktMS4yLTMuMi0xLjJzLTIuNC40LTMuMiwxLjJjLS44LjgtMS4yLDEuOC0xLjIsM3MuNCwyLjIsMS4yLDNjLjguOCwxLjksMS4yLDMuMiwxLjJaIi8+CiAgICAgIDxwYXRoIGNsYXNzPSJjbHMtMiIgZD0iTTI3OC41LDM1LjljMC0xLjktMS41LTMuMy0zLjQtMy4zcy0zLjQsMS43LTMuNCwzLjZ2MzguOGMwLDEuNy0uMiwzLS41LDQuMXMtLjcsMS45LTEuMywyLjZjLS41LjctMi40LDEuOC0zLjIsMi4zLS4xLDAtLjIuMi0uMy4yLS40LjMtLjguNi0xLDEuMS0uMS4yLS4yLjQtLjIuNi0uMS42LS4yLDEuMiwwLDEuOGgwYy4yLjUuNS45LjksMS4yaC4xYy42LjQsMS4yLjUsMi4xLjVoLjFjLjksMCwxLjktLjQsMy0uOS4zLS4yLjctLjQsMS0uNi40LS4zLjktLjYsMS4zLS45LjMtLjIuNy0uNS45LS44aDBjMS0xLDItMi4yLDIuNi0zLjguNy0xLjYsMS0zLjcsMS02LjJ2LTM5LjFoMHYtMS4zaC4zWiIvPgogICAgPC9nPgogIDwvZz4KICA8cGF0aCBjbGFzcz0iY2xzLTEiIGQ9Ik0xNi45LDYxLjhjNC44LDUuOSwxMSwxMC44LDE3LjksMTQuMWgwYy0zLjItNi44LTUtMTQuNi01LTIyLjZzMCwwLDAtLjJ2LTEuOGMuMy03LjcsMi4yLTE0LjksNS40LTIxLjRoMGM0LjktMTAsMTMuMi0xNy43LDIzLTIyLjksNy0zLjcsMTQuOS02LjIsMjMuMy02LjQtMS42LS40LTMuNi0uNy01LjMtLjdoLTM2LjdjLTEuNywwLTMuNC4yLTUuMS42LTUuNiwxLjQtMTAuNCw0LjktMTMuMywxMGwtMTUuMywyNi41Yy45LDUuNywyLjgsMTEsNS40LDE1LjksMS42LDMuMSwzLjIsNi4xLDUuNCw4LjhoLjJaIi8+CiAgPHBhdGggY2xhc3M9ImNscy00IiBkPSJNNTgsMTAwLjFjLTYsMy4yLTEzLjEsNS4yLTIwLjIsNS45aDQwLjNjNi45LS42LDEzLjEtNC41LDE2LjYtMTAuNWwxNS41LTI2LjZjLS45LTUuNy0yLjgtMTEtNS40LTE1LjktNS4zLTEwLTEzLjgtMTguMi0yNC4xLTIzLjFoMGMzLjIsNi42LDUuMSwxMy44LDUuNCwyMS40djEuNmMwLC41LDAsMCwwLC4ydi4yYzAsOC0xLjgsMTUuNy01LDIyLjUiLz4KICA8cGF0aCBjbGFzcz0iY2xzLTUiIGQ9Ik04MSw3NS45Yy03LDMuNC0xNC44LDUuMy0yMy4xLDUuM3MtMTYuMS0xLjktMjMuMS01LjNoMGMtNi45LTMuNC0xMy04LjItMTcuOC0xNC4xLTIuMi0yLjctNC01LjYtNS43LTguNy0yLjYtNC45LTQuNS0xMC40LTUuNS0xNi4xaDBsLTMuMSw1LjVjLTMuOCw2LjYtMy44LDE0LjcsMCwyMS4zbDMsNS4zLDE1LjMsMjYuNWMzLjUsNiw5LjcsOS45LDE2LjYsMTAuNWguNWM3LjEtLjcsMTMuNy0yLjcsMTkuNy01LjgsMTAuMS01LjMsMTguMi0xMy44LDIzLjEtMjQuMmgwdi0uMloiLz4KICA8cGF0aCBjbGFzcz0iY2xzLTMiIGQ9Ik0xMTMuMSw0Mi40bC0zLTUuMy0xNS4zLTI2LjVjLTIuOS01LjEtNy44LTguNi0xMy4zLTEwaDBjLTguNC4yLTE2LjQsMi40LTIzLjQsNi4xLTkuOCw1LjItMTguMSwxMy40LTIzLDIzLjNoMGM2LjktMy4zLDE0LjktNS4xLDIzLTUuMXMxNS44LDEuOCwyMi43LDUuMWgwYzEwLjMsNC45LDE4LjcsMTMsMjQsMjMsMi42LDQuOSw0LjQsMTAuMiw1LjQsMTUuOWgwbDMtNS4yYzMuOC02LjYsMy43LTE0LjcsMC0yMS4zaDBaIi8+Cjwvc3ZnPg==";
const CSS=`
*{box-sizing:border-box;margin:0;padding:0}
:host{display:block}
#stage{position:absolute;left:0;top:0;width:1080px;height:1080px;transform-origin:0 0;overflow:hidden;text-align:left;line-height:normal;font-weight:400;letter-spacing:0;font-family:var(--font-sans);color:#16181d;text-rendering:geometricPrecision;-webkit-font-smoothing:antialiased;
background:radial-gradient(900px 700px at 8% 0%,#dbe7ff,transparent 70%),radial-gradient(800px 700px at 100% 100%,#e6defa,transparent 70%),#eef1f8}
#cam{position:absolute;left:0;top:0;width:1200px;height:1200px;transform-origin:0 0}
#app{position:absolute;inset:0;border-radius:22px;background:#f6f7f9;overflow:hidden}
#shadow{position:absolute;inset:0;border-radius:22px;box-shadow:0 24px 60px rgba(38,52,110,.20),0 2px 8px rgba(38,52,110,.10)}
svg.i{width:18px;height:18px;stroke-width:1.8;flex:none;display:block}
.abs{position:absolute}.row{display:flex;align-items:center}.card{position:absolute;background:#fff;border-radius:12px;box-shadow:0 1px 6px rgba(20,30,60,.07)}
#side{position:absolute;left:8px;top:8px;bottom:8px;width:206px;background:#fff;border-radius:16px;box-shadow:0 1px 8px rgba(20,30,60,.08)}
#side img{position:absolute;left:20px;top:21px;width:164px}
.nav{position:absolute;left:10px;width:186px;height:36px;border-radius:9px;padding:0 11px;display:flex;align-items:center;gap:9px;font-size:14px;color:#22262f;white-space:nowrap}
.nav .r{margin-left:auto}.nav svg.i{width:17px;height:17px}.nav .r svg.i{width:15px;height:15px}
.nav .on{position:absolute;inset:0;border-radius:9px;background:linear-gradient(90deg,#3f74f3,#4a57dd);opacity:0;z-index:0;box-shadow:0 3px 8px rgba(63,100,230,.3)}
.nav .sub{position:absolute;inset:0;border-radius:9px;background:#e3e8f5;opacity:0}
.nav>*:not(.on):not(.sub){position:relative;z-index:1}
.hr{position:absolute;left:18px;right:22px;height:1px;background:#e8eaf0}
#top{position:absolute;left:226px;top:8px;right:8px;height:58px;background:#fff;border-radius:14px;box-shadow:0 1px 8px rgba(20,30,60,.07)}
.btn{background:linear-gradient(90deg,#3f74f3,#4a57dd);color:#fff;border-radius:9px;display:flex;align-items:center;justify-content:center;gap:7px;font-weight:500;font-size:14px;height:40px}
.btn svg.i{width:16px;height:16px;stroke-width:2.4}
.ghost{border:1px solid #c9cdd6;border-radius:9px;background:#fff;display:flex;align-items:center;justify-content:center;gap:7px;font-size:14px;height:40px;color:#444a57}
.page{position:absolute;left:0;top:0;width:1200px;height:1200px}
.pg{position:absolute;display:flex;background:#eeeff2;border-radius:20px;height:38px;align-items:center;font-size:13.5px;font-weight:500}
.pg span{height:32px;display:flex;align-items:center;padding:0 16px;border-radius:17px;margin:0 3px}.pg .a{background:#3478f6;color:#fff}
h3{font-size:15px;font-weight:600}.mut{color:#868c99}
.av{border-radius:50%;overflow:hidden;flex:none;display:block}
.flag{width:19px;height:13px;border-radius:2px;flex:none;box-shadow:0 0 0 .5px rgba(0,0,0,.18)}
.st{border-radius:7px;color:#fff;font-weight:500;font-size:13px;display:flex;align-items:center;justify-content:center;height:27px}
.Paid{background:#64c583}.Completed{background:#2f7d41}.Open{background:#bd8420}.Draft{background:#7a808c}
.tr{position:absolute;left:0;right:0;border-bottom:1px solid #eceef2;font-size:13.8px}
.tr>div,.th>div{position:absolute;top:0;height:100%;display:flex;align-items:center;gap:8px;white-space:nowrap}
.th{position:absolute;left:0;right:0;font-size:13.8px;color:#4a505c;border-bottom:1px solid #dfe2e8}
.cb{width:16px;height:16px;border:1.4px solid #aeb4c0;border-radius:5px;background:#fff}
.modal{position:absolute;background:#fff;border-radius:16px;box-shadow:0 14px 50px rgba(25,32,60,.32);transform-origin:50% 40%}
.lab{position:absolute;font-size:13.5px;font-weight:500}.inp{position:absolute;height:42px;border:1.3px solid #dde0e7;border-radius:9px;font-size:14px;display:flex;align-items:center;padding:0 12px;gap:9px;background:#fff;white-space:nowrap;overflow:hidden}
.inp .r{margin-left:auto;color:#8a909c}.ph{color:#a4a9b4}
.dd{position:absolute;background:#fff;border-radius:10px;box-shadow:0 10px 32px rgba(25,32,60,.24);overflow:hidden;transform-origin:50% 0;z-index:5}
.op{height:44px;display:flex;align-items:center;padding:0 14px;gap:10px;font-size:14px;position:relative;white-space:nowrap}.op .r{margin-left:auto}
.op.h{background:#e9effd}
.tag{background:#eceef3;border-radius:6px;font-size:12.5px;font-weight:600;padding:4px 10px;position:absolute}
.edit{position:absolute;background:#1f63f0;color:#fff;font-size:12px;padding:2px 11px;border-radius:4px 4px 4px 0}
.bdg{background:#0c0d10;color:#fff;border-radius:6px;font-size:12px;font-weight:500;padding:2px 7px}
.pf{border-radius:6px;padding:3px 9px;color:#2c8a43;background:#edf8ef;font-weight:500}
#cur{position:absolute;left:0;top:0;width:34px;height:34px;filter:drop-shadow(0 3px 5px rgba(0,0,0,.35))}
#rip{position:absolute;left:0;top:0;width:60px;height:60px;border-radius:50%;border:3px solid #3f74f3;background:rgba(63,116,243,.18)}
b{font-weight:600}.n{font-variant-numeric:tabular-nums}

#cur,#rip,#hov,#spot{pointer-events:none}
.mouse #cur,.mouse #rip{visibility:hidden}
.btn,.ghost,.pg span,.nav,.tr,.card,.st,.inp,.op{transition:background-color .18s,box-shadow .22s,filter .18s,border-color .18s}
.mouse .btn:hover{filter:brightness(1.12);box-shadow:0 6px 16px rgba(63,100,230,.42)}
.mouse .ghost:hover,.mouse .inp:hover{border-color:#3f74f3!important;box-shadow:0 0 0 3px rgba(63,116,243,.14)}
.mouse .pg span:not(.a):hover{background:#fff;box-shadow:0 1px 5px rgba(20,30,60,.16)}
.mouse .nav:hover{background:#edf1fb}.mouse .op:hover{background:#e9effd}
.mouse #dash .card:hover{box-shadow:0 0 0 1.5px rgba(63,116,243,.45),0 14px 34px rgba(38,60,140,.18)}
.mouse .lr:hover,.mouse .rr:hover{background:#eaf0ff;box-shadow:inset 3px 0 0 #3f74f3}
.mouse #nr:hover #nh,.mouse .rr:hover #rh{background:#d8e4ff}
#lrs .lr{transition:background-color .18s,filter .25s}
.f-Unpaid .lr:not(.is-Open),.f-Paid .lr.is-Open{filter:opacity(.16)}
#n-dash,#n-inv,#n-ov,#bnew,#bsave,#s-2{cursor:pointer}#list .pg span{cursor:default}
#chart{cursor:crosshair}
#hov{position:absolute;left:0;top:0;width:300px;padding:16px 18px;border-radius:14px;background:#1b2440;color:#fff;font-size:14.5px;line-height:1.75;box-shadow:0 18px 44px rgba(16,24,60,.38);opacity:0;transition:opacity .16s;z-index:30}
#hov.on{opacity:1}#hov b{font-size:15.5px}#hov .row{justify-content:space-between;gap:14px;color:#c3cceb}#hov .row b{color:#fff;font-size:14.5px;white-space:nowrap}#hov .sum{border-top:1px solid #3a4775;margin-top:7px;padding-top:7px}#hov .sum b{color:#7fe09a;font-size:17px}
#hov .ttl{display:flex;align-items:center;gap:9px;margin-bottom:5px;white-space:nowrap}
#spot{position:absolute;border-radius:14px;box-shadow:0 0 0 3px #3f74f3,0 0 0 2400px rgba(18,25,52,.46);opacity:0;z-index:25;transition:opacity .22s,left .3s,top .3s,width .3s,height .3s}
#spot.on{opacity:1}
`;
const HTML=`<div id="cam"><div id="shadow"></div><div id="app">
<div id="side"></div><div id="top"></div>
<div id="dash" class="page"></div><div id="list" class="page"></div><div id="inv" class="page"></div><div id="rep" class="page"></div>
<div id="spot"></div></div></div>
<div id="rip"></div>
<svg id="cur" viewBox="0 0 24 24"><path d="M5 2.5v17.2l4.4-4.1 2.9 6.6 2.9-1.3-2.9-6.4 6-.4z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg><div id="hov"></div>`;
function makeDemo(root){

const IC={"circle-check": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m16 9-5.5 5.5L8 12\" /> </svg>", "smartphone": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"2\" ry=\"2\" /> <path d=\"M12 18h.01\" /> </svg>", "user-round": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <circle cx=\"12\" cy=\"8\" r=\"5\" /> <path d=\"M20 21a8 8 0 0 0-16 0\" /> </svg>", "square-plus": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <path d=\"M8 12h8\" /> <path d=\"M12 8v8\" /> </svg>", "trending-up": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M16 7h6v6\" /> <path d=\"m22 7-8.5 8.5-5-5L2 17\" /> </svg>", "list-checks": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M13 5h8\" /> <path d=\"M13 12h8\" /> <path d=\"M13 19h8\" /> <path d=\"m3 17 2 2 4-4\" /> <path d=\"m3 7 2 2 4-4\" /> </svg>", "barcode": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M3 5v14\" /> <path d=\"M8 5v14\" /> <path d=\"M12 5v14\" /> <path d=\"M17 5v14\" /> <path d=\"M21 5v14\" /> </svg>", "files": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8\" /> <path d=\"M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z\" /> <path d=\"M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1\" /> </svg>", "search": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"m21 21-4.34-4.34\" /> <circle cx=\"11\" cy=\"11\" r=\"8\" /> </svg>", "chevron-down": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"m6 9 6 6 6-6\" /> </svg>", "cog": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M11 10.27 7 3.34\" /> <path d=\"m11 13.73-4 6.93\" /> <path d=\"M12 22v-2\" /> <path d=\"M12 2v2\" /> <path d=\"M14 12h8\" /> <path d=\"m17 20.66-1-1.73\" /> <path d=\"m17 3.34-1 1.73\" /> <path d=\"M2 12h2\" /> <path d=\"m20.66 17-1.73-1\" /> <path d=\"m20.66 7-1.73 1\" /> <path d=\"m3.34 17 1.73-1\" /> <path d=\"m3.34 7 1.73 1\" /> <circle cx=\"12\" cy=\"12\" r=\"2\" /> <circle cx=\"12\" cy=\"12\" r=\"8\" /> </svg>", "settings": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /> <circle cx=\"12\" cy=\"12\" r=\"3\" /> </svg>", "plus": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M5 12h14\" /> <path d=\"M12 5v14\" /> </svg>", "file-text": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /> <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /> <path d=\"M10 9H8\" /> <path d=\"M16 13H8\" /> <path d=\"M16 17H8\" /> </svg>", "save": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\" /> <path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\" /> <path d=\"M7 3v4a1 1 0 0 0 1 1h7\" /> </svg>", "shopping-bag": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M16 10a4 4 0 0 1-8 0\" /> <path d=\"M3.103 6.034h17.794\" /> <path d=\"M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z\" /> </svg>", "users": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" /> </svg>", "chart-line": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /> <path d=\"m19 9-5 5-4-4-3 3\" /> </svg>", "plane-takeoff": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M2 22h20\" /> <path d=\"M6.36 17.4 4 17l-2-4 1.1-.55a2 2 0 0 1 1.8 0l.17.1a2 2 0 0 0 1.8 0L8 12 5 6l.9-.45a2 2 0 0 1 2.09.2l4.02 3a2 2 0 0 0 2.1.2l4.19-2.06a2.4 2.4 0 0 1 1.73-.17L21 7a1.4 1.4 0 0 1 .87 1.99l-.38.76c-.23.46-.6.84-1.07 1.08L7.58 17.2a2 2 0 0 1-1.22.18Z\" /> </svg>", "arrow-down-right": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"m7 7 10 10\" /> <path d=\"M17 7v10H7\" /> </svg>", "sliders-horizontal": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M10 5H3\" /> <path d=\"M12 19H3\" /> <path d=\"M14 3v4\" /> <path d=\"M16 17v4\" /> <path d=\"M21 12h-9\" /> <path d=\"M21 19h-5\" /> <path d=\"M21 5h-7\" /> <path d=\"M8 10v4\" /> <path d=\"M8 12H3\" /> </svg>", "bell": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M10.268 21a2 2 0 0 0 3.464 0\" /> <path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" /> </svg>", "arrow-up-right": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M7 7h10v10\" /> <path d=\"M7 17 17 7\" /> </svg>", "undo-2": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M9 14 4 9l5-5\" /> <path d=\"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11\" /> </svg>", "clipboard-list": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\" /> <path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\" /> <path d=\"M12 11h4\" /> <path d=\"M12 16h4\" /> <path d=\"M8 11h.01\" /> <path d=\"M8 16h.01\" /> </svg>", "download": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M12 15V3\" /> <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /> <path d=\"m7 10 5 5 5-5\" /> </svg>", "x": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M18 6 6 18\" /> <path d=\"m6 6 12 12\" /> </svg>", "list": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M3 5h.01\" /> <path d=\"M3 12h.01\" /> <path d=\"M3 19h.01\" /> <path d=\"M8 5h13\" /> <path d=\"M8 12h13\" /> <path d=\"M8 19h13\" /> </svg>", "warehouse": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11\" /> <path d=\"M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.132-1.803l7.95-3.974a2 2 0 0 1 1.837 0l7.948 3.974A2 2 0 0 1 22 8z\" /> <path d=\"M6 13h12\" /> <path d=\"M6 17h12\" /> </svg>", "layout-list": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\" /> <path d=\"M14 4h7\" /> <path d=\"M14 9h7\" /> <path d=\"M14 15h7\" /> <path d=\"M14 20h7\" /> </svg>", "receipt-text": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M13 16H8\" /> <path d=\"M14 8H8\" /> <path d=\"M16 12H8\" /> <path d=\"M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z\" /> </svg>", "refresh-cw": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" /> <path d=\"M21 3v5h-5\" /> <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" /> <path d=\"M8 16H3v5\" /> </svg>", "house": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /> <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" /> </svg>", "chevron-up": "<svg class=\"i\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"m18 15-6-6-6 6\" /> </svg>"};
const $=s=>root.querySelector(s),ic=(n,st='')=>IC[n].replace('<svg',`<svg style="${st}"`);
const fmt=(n,d=2)=>n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});const usd=n=>'$ '+fmt(n);
/* ---------- invented data ---------- */
const FL={ES:'linear-gradient(#c8202f 27%,#f7c325 27% 73%,#c8202f 73%)',DE:'linear-gradient(#111 33%,#d22 33% 66%,#fc0 66%)',NL:'linear-gradient(#b0202c 33%,#fff 33% 66%,#21468b 66%)',IT:'linear-gradient(90deg,#0a8c45 33%,#fff 33% 66%,#cd212a 66%)',PL:'linear-gradient(#fff 50%,#dc143c 50%)',FR:'linear-gradient(90deg,#1f3f94 33%,#fff 33% 66%,#e1303b 66%)',IE:'linear-gradient(90deg,#169b62 33%,#fff 33% 66%,#ff883e 66%)',SE:'linear-gradient(90deg,transparent 30%,#fecc02 30% 46%,transparent 46%),linear-gradient(#1b5fa8 40%,#fecc02 40% 60%,#1b5fa8 60%)',BE:'linear-gradient(90deg,#111 33%,#fae042 33% 66%,#ed2939 66%)'};
const flag=c=>`<i class="flag" style="background:${FL[c]}"></i>`;
const MG={Sofia:['#f0c3a0','#4a2c22','#ffffff',1],Daniel:['#eab68f','#8a5a30','#22314f',0],Priya:['#b97a52','#1d1516','#f3b13c',1]};
const av=(n,s)=>{const[a,h,c,l]=MG[n];return `<svg class="av" width="${s}" height="${s}" viewBox="0 0 40 40"><rect width="40" height="40" fill="${n=='Sofia'?'#3465e8':n=='Daniel'?'#5a86f2':'#2448b8'}"/>${l?`<path d="M10.5 31V16.5a9.5 9.5 0 0 1 19 0V31z" fill="${h}"/>`:''}<path d="M4 42c0-8.5 7-12 16-12s16 3.500 16 12z" fill="${c}"/><path d="M16.500 24h7v6.500a3.500 3.500 0 0 1-7 0z" fill="${a}" style="filter:brightness(.9)"/><ellipse cx="20" cy="18.500" rx="6.800" ry="8" fill="${a}"/>${l?`<path d="M12.700 19c0-8 3-10.500 7.800-10.500S27.500 12 27.400 19c-1.500-1.500-2.400-4-2.700-5.500-3 2-7.500 2.300-9.700 2-.5 1.500-1.300 3-2.300 3.500z" fill="${h}"/>`:`<path d="M12.800 17c-.8-6.500 2.500-9.500 7.400-9.500s8 3 7 9.500c-1-1-1.200-3-1.700-4-3 1-8 1-11 0-.5 1-.9 3-1.700 4z" fill="${h}"/>`}</svg>`};
const CU=[['Veltrano Movil S.L.','ES'],['Lumeriq Telecom GmbH','DE'],['Brightquay Retail B.V.','NL'],['Casa Movira S.r.l.','IT'],['Tavrix Elektronika Sp. z o.o.','PL'],['Zephirel Mobile SARL','FR'],['Oakmere Wireless Ltd','IE'],['Nordhaven Devices AB','SE'],['Quadrel Trading BV','BE']];
const SU=[['Hanlo Devices','HD-4471'],['Pacivo Supply','PV-2209'],['Merrow Tech','MT-0863'],['Skylark Parts','SKP-317'],['Orvane Global','OG-5520']];
const NEW={ref:'INV-1048',c:CU[2],m:'Sofia',d:'30 Nov',q:120,t:49700,s:'Draft',su:SU[0],cost:44520,ship:260,awb:'7714 2086'};
const Q=[60,150,45,200,80,35,96,240,72,120,50,180,64,300,40,110,85,25,140,75,55];
const R=Q.map((q,i)=>{const u=[388,412,265,342,455,298,376][i%7],t=q*u+[180,240,95,310][i%4],ship=[180,240,95,310][i%4],cost=Math.round(q*u*[.91,.935,.895,.92,.905][i%5]);
return{ref:'INV-'+(1047-i),c:CU[(i*4+1)%9],m:['Daniel','Sofia','Priya','Sofia','Daniel'][i%5],d:String(30-Math.floor((i+1)*.62)).padStart(2,'0')+' Nov',q,t,ship,cost,s:['Paid','Completed','Completed','Open','Paid','Completed','Paid'][i%7],su:SU[(i*2+1)%5],awb:(6120+i*173)+' '+(3305+i*241)}});
/* ---------- chrome ---------- */
let y=66,H=`<img src="${LOGO}">`;
const nav=(id,icon,t,r='',sub)=>{H+=`<div class="nav" id="n-${id}" style="top:${y}px;${sub?'left:34px;width:162px;height:33px;font-size:13.5px':''}"><i class="on"></i><i class="sub"></i>${ic(icon)}<span>${t}</span>${r?`<span class="r">${ic(r)}</span>`:''}</div>`;y+=sub?34:37};
const hr=()=>{H+=`<div class="hr" style="top:${y+8}px"></div>`;y+=18};
nav('dash','house','Dashboard');hr();nav('sales','clipboard-list','Sales','chevron-up');nav('quo','receipt-text','Quotations','',1);nav('so','file-text','Sales Orders','',1);nav('inv','files','Invoices','',1);
nav('pick','list-checks','Picklists');nav('back','refresh-cw','Backorders');nav('pur','shopping-bag','Purchases','chevron-down');hr();nav('ret','undo-2','Returns','square-plus');nav('ops','cog','Operations','square-plus');nav('log','plane-takeoff','Logistics','chevron-down');nav('con','users','Contacts','square-plus');hr();
nav('wh','warehouse','Warehouse','square-plus');nav('pro','smartphone','Products','square-plus');nav('ser','barcode','Serials');nav('rep','chart-line','Reports','chevron-up');nav('ov','layout-list','Overview','',1);nav('pl','trending-up','Profit and Loss','',1);nav('cr','user-round','Contact Revenue','',1);nav('sm','users','Sales Managers','',1);hr();nav('set','settings','Settings');
H+=`<div class="row" style="position:absolute;left:10px;right:10px;bottom:10px;height:42px;border-radius:11px;background:#e3e8f5;justify-content:center;gap:8px;font-size:13.500px;font-weight:500">Currency: USD ${ic('chevron-up','width:14px')}</div>`;
$('#side').innerHTML=H;
$('#top').innerHTML=`<div id="title" class="abs" style="left:20px;top:16px;font-size:17px;font-weight:500"></div>
<div class="row abs mut" style="left:290px;top:11px;width:240px;height:36px;border:1.2px solid #a9aeb9;border-radius:19px;padding:0 14px;font-size:14px">Search<span style="margin-left:auto">${ic('search','width:15px')}</span></div>
<div class="row abs" style="right:16px;top:9px;height:40px;gap:13px;font-size:14px;font-weight:500"><span>Welcome, Halden Trading</span>${ic('circle-check')}<span style="position:relative">${ic('bell')}<i style="position:absolute;right:-1px;top:-2px;width:8px;height:8px;border-radius:50%;background:#e02d3c"></i></span><span class="btn" style="border-radius:20px;padding:0 15px">${ic('plus')}Create</span>${av('Priya',28)}</div>`;
/* ---------- dashboard ---------- */
const DV=[42,96,71,118,64,25,30,88,132,156,121,97,38,44,105,148,176,139,112,52,47,126,168,205,181,143,66,72,158,214].map((v,i)=>v*1000+i*137);
const REV=DV.reduce((a,b)=>a+b,0),SH={Sofia:42,Daniel:33,Priya:25};
const CX=i=>66+i*(862/29),CY=v=>262-v/250000*232;
let P=`M${CX(0)} ${CY(DV[0])}`;for(let i=1;i<30;i++){const m=(CX(i-1)+CX(i))/2;P+=`C${m} ${CY(DV[i-1])} ${m} ${CY(DV[i])} ${CX(i)} ${CY(DV[i])}`}
const months=['Mar','Apr','May','Jun','Jul','Aug','Sep','Oct'];
$('#dash').innerHTML=`<div class="card" id="cs" style="left:226px;top:80px;width:966px;height:528px">
<h3 class="abs" style="left:18px;top:15px">Sales Statistics</h3>
<div class="pg" style="left:16px;top:48px"><span>Day</span><span>Week</span><span class="a">Month</span><span>Year</span></div>
<div class="pg" style="right:16px;top:48px"><span class="a">Total Revenue</span><span>Sales Revenue</span><span>Import Revenue</span></div>
<div class="pg" style="left:16px;right:16px;top:100px;height:42px;justify-content:space-between;background:#f5f6f8;font-weight:400">${months.map(m=>`<span>${m}</span>`).join('')}<span class="a">Nov</span></div>
<div class="abs" style="left:20px;top:157px;font-size:15px">Total Revenue: <b id="rev" class="n" style="font-size:21px;margin-left:4px"></b></div>
<div class="abs mut" style="left:20px;top:189px;font-size:13px">Period: 01 – 30 Nov</div>
<svg class="abs" id="chart" style="left:14px;top:216px" width="940" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a7ff5" stop-opacity=".48"/><stop offset="1" stop-color="#4a7ff5" stop-opacity="0"/></linearGradient><clipPath id="cl"><rect id="clr" x="0" y="0" width="940" height="300"/></clipPath></defs>
${[0,50,100,150,200,250].map(v=>`<path d="M66 ${CY(v*1000)}H928" stroke="#b9bfca" stroke-dasharray="4 5"/><text x="56" y="${CY(v*1000)+4}" text-anchor="end" font-size="12" fill="#5b616d">$ ${v}${v?'k':''}</text>`).join('')}
${DV.map((_,i)=>i%2?'':`<text x="${CX(i)}" y="284" text-anchor="middle" font-size="12" fill="#5b616d">${i+1}</text>`).join('')}
<g clip-path="url(#cl)"><path d="${P}L${CX(29)} 262L${CX(0)} 262Z" fill="url(#g)"/><path d="${P}" fill="none" stroke="#3f74f3" stroke-width="2.600"/></g>
<g id="tip"><path id="tl" d="M0 20V262" stroke="#3f74f3" stroke-width="1.200" stroke-dasharray="3 3"/><circle id="td" r="6" fill="#fff" stroke="#3f74f3" stroke-width="3"/><g id="tb"><rect x="-58" y="-60" width="116" height="44" rx="8" fill="#1b2440"/><text id="t1" y="-42" text-anchor="middle" font-size="11.500" fill="#b7c3e6"></text><text id="t2" y="-25" text-anchor="middle" font-size="14" font-weight="600" fill="#fff"></text></g></g></svg></div>
<div class="card" id="cw" style="left:226px;top:622px;width:476px;height:236px"><h3 class="abs" style="left:18px;top:15px">Top Performer</h3><span class="abs mut" style="right:18px;top:17px;font-size:12.500px">November</span>
<div class="abs" style="left:46px;top:58px">${av('Sofia',118)}</div><b class="abs" style="left:46px;width:118px;text-align:center;top:186px;font-size:15px">Sofia</b>
<div class="abs" style="left:214px;top:78px"><b id="wr" class="n" style="font-size:23px"></b><div class="mut" style="font-size:14px;line-height:25px;margin-top:6px">14 New customers<br>63 Invoices<br>58 Completed orders</div></div></div>
${[['Products sold','arrow-up-right','#2f8a45','#e8f5ea','ps',622],['Credit notes','arrow-down-right','#cf3340','#fdeaec','cn',747]].map(a=>`<div class="card row" style="left:716px;top:${a[5]}px;width:476px;height:111px;padding:0 24px;gap:18px;font-size:16px;font-weight:500"><span class="row" style="width:52px;height:52px;border-radius:50%;background:${a[3]};color:${a[2]};justify-content:center">${ic(a[1])}</span>${a[0]}<b id="${a[4]}" class="n" style="margin-left:auto;font-size:19px"></b></div>`).join('')}
<div class="card" id="ct" style="left:226px;top:872px;width:476px;height:312px"><h3 class="abs" style="left:18px;top:16px">Sales Team – Monthly Sales</h3>${Object.keys(SH).map((n,i)=>`<div class="row abs" style="left:20px;right:20px;top:${64+i*78}px;height:56px;gap:15px">${av(n,48)}<div style="flex:1"><div style="font-size:14.500px;margin-bottom:9px">${n}</div><div style="height:8px;border-radius:4px;background:#e4eafb;overflow:hidden"><div class="tb" data-v="${SH[n]}" style="height:8px;border-radius:4px;background:linear-gradient(90deg,#3f74f3,#6a5be0)"></div></div></div><b class="tp n" data-v="${SH[n]}" style="font-size:15px;color:#3f63e6;width:46px;text-align:right"></b></div>`).join('')}</div>
<div class="card" id="cg" style="left:716px;top:872px;width:231px;height:312px"><h3 class="abs" style="left:16px;top:16px">Payments</h3><svg class="abs" style="left:15px;top:72px" width="200" height="120"><path d="M22 106a78 78 0 0 1 156 0" fill="none" stroke="#eceef2" stroke-width="19" stroke-linecap="round"/><path id="ga" d="M22 106a78 78 0 0 1 156 0" fill="none" stroke="#3b9a50" stroke-width="19" stroke-linecap="round" pathLength="100"/></svg><b id="gp" class="abs n" style="left:0;right:0;text-align:center;top:140px;font-size:25px"></b><div class="abs" style="left:26px;right:26px;top:226px;font-size:13.500px;line-height:27px"><div class="row"><i style="width:9px;height:9px;border-radius:50%;background:#3b9a50;margin-right:9px"></i>Paid<b style="margin-left:auto">128</b></div><div class="row"><i style="width:9px;height:9px;border-radius:50%;background:#cfd4dd;margin-right:9px"></i>Open<b style="margin-left:auto">18</b></div></div></div>
<div class="card" id="cti" style="left:961px;top:872px;width:231px;height:312px"><h3 class="abs" style="left:16px;top:16px">Top Invoices</h3>${[...R].sort((a,b)=>b.t-a.t).slice(0,4).map((r,i)=>`<div class="abs" style="left:16px;right:14px;top:${54+i*62}px;font-size:13.500px"><b>${r.ref}</b><div class="mut n" style="font-size:12.500px;margin-top:3px">${usd(r.t)}</div><span class="st ${r.s}" style="position:absolute;right:0;top:4px;width:84px;font-size:12px;height:25px">${r.s}</span></div>`).join('')}</div>`;
/* ---------- invoices ---------- */
const plane=(r,id='')=>`<span ${id} style="color:${r.s=='Completed'||r.s=='Paid'?'#2f8a45':'#9aa0ac'}">${ic('plane-takeoff')}</span>`;
const LX=[18,48,150,408,522,618,690,806,846];
const lrow=(r,i,n)=>`<div class="tr ${n?'':'lr is-'+r.s}" ${n?'id="nr"':''} style="height:46px;${n?'':`top:${i*46}px`}">${n?'<i id="nh" style="position:absolute;inset:0;background:#e6eefe"></i>':''}${[`<i class="cb"></i>`,`<b style="font-weight:500">${r.ref}</b>`,flag(r.c[1])+r.c[0],av(r.m,27)+r.m,r.d,r.q,`<span class="n">${usd(r.t)}</span>`,plane(r,n?'id="np"':'')].map((c,k)=>`<div style="left:${LX[k]}px">${c}</div>`).join('')}<div style="left:${LX[8]}px;width:102px">${n?'<span id="ns" class="st Draft" style="width:100px">Draft</span>':`<span class="st ${r.s}" style="width:100px">${r.s}</span>`}</div></div>`;
$('#list').innerHTML=`<div class="card" style="left:226px;top:80px;width:966px;height:1112px;overflow:hidden"><div class="btn abs" id="bnew" style="left:18px;top:18px;width:88px">${ic('plus')}New</div><div class="ghost abs" style="left:116px;top:18px;width:88px">${ic('sliders-horizontal','width:15px')}Filter</div><div class="pg" style="left:216px;top:19px"><span class="a">All</span><span>Unpaid</span><span>Paid</span></div><div class="ghost abs mut" style="right:130px;top:18px;width:220px;justify-content:space-between;padding:0 14px;border-radius:20px;border-color:#e2e4ea">Search ${ic('search','width:15px')}</div><div class="ghost abs" style="right:18px;top:18px;width:100px">${ic('download','width:15px')}Export</div>
<div class="th" style="top:74px;height:42px">${['<i class="cb"></i>','Reference','Customer','Manager','Date','Qty','Total','','Status'].map((c,k)=>`<div style="left:${LX[k]}px">${c}</div>`).join('')}</div><div class="abs" style="left:0;right:0;top:116px;height:990px;overflow:hidden">${lrow(NEW,0,1)}<div id="lrs" class="abs" style="left:0;right:0;top:0">${R.map((r,i)=>lrow(r,i)).join('')}</div></div></div>`;
/* ---------- new invoice ---------- */
const PR=[['Novix P12 256GB, Graphite',388,340],['Novix P12 Pro 256GB, Graphite',412,480],['Novix P12 Pro 512GB, Silver',476,125],['Novix P12 Lite 128GB, Blue',265,610]];
$('#inv').innerHTML=`<div id="paper"><h3 class="abs" style="left:262px;top:96px;font-size:18px">New Invoice</h3><div class="btn abs" id="bsave" style="left:734px;top:88px;width:92px">${ic('save')}Save</div><div class="ghost abs" style="left:836px;top:88px;width:92px">${ic('x','width:15px')}Cancel</div>
<div class="card" style="left:262px;top:142px;width:666px;height:720px;border-radius:6px"><img src="${LOGO}" class="abs" style="left:28px;top:36px;width:210px"><div class="abs" style="right:28px;top:28px;text-align:right;font-size:13px;line-height:21px"><b>Halden Trading</b><br>Harbour Court 14, Unit 6<br>billing@haldentrading.example</div>
<span class="edit" style="left:28px;top:134px">Edit</span><i class="abs" style="left:28px;top:154px;width:2px;height:126px;background:#1f63f0"></i><span class="tag" style="left:44px;top:166px">Customer</span><span class="tag" style="left:380px;top:166px">Transit Company</span>
<div id="pc" class="abs" style="left:44px;top:203px;right:0;font-size:13.500px;line-height:22px"><b>Brightquay Retail B.V.</b><br>Lindekade 218<br>Netherlands<div class="abs" style="left:336px;top:0"><b>Corvane Freight</b><br>Air express<br>DAP</div></div><div id="pc0" class="abs mut" style="left:44px;top:203px;font-size:13.500px">No contact selected</div>
<span class="edit" style="left:28px;top:312px">Edit</span><i class="abs" style="left:28px;top:332px;width:2px;height:260px;background:#1f63f0"></i><i class="abs" style="left:44px;top:346px;font-size:20px;color:#596070">Invoice INV-1048</i><div class="abs" style="right:28px;top:344px;font-size:13px;line-height:21px"><b>Invoice Date</b>&nbsp; 30 Nov<br><b>Due Date</b>&nbsp; 07 Dec</div>
<div class="abs" style="left:44px;right:28px;top:402px;height:34px;border-bottom:1px solid #e6e8ee;font-size:13.500px;color:#5b616d"><span class="abs" style="left:0">Qty</span><span class="abs" style="left:62px">Model</span><span class="abs" style="right:120px">Price</span><span class="abs" style="right:0">Total</span></div>
<div id="pl0" class="abs mut" style="left:106px;top:452px;font-size:14px">No models added yet</div><div id="pl" class="abs" style="left:44px;right:28px;top:452px;font-size:14px;font-weight:500"><span class="abs">120 x</span><span class="abs" style="left:62px;white-space:nowrap">Novix P12 Pro 256GB, Graphite</span><span class="abs" style="right:120px;white-space:nowrap">$ 412.00</span><span class="abs" style="right:0;white-space:nowrap">$ 49,440.00</span></div>
<div class="abs" style="right:28px;top:520px;font-size:14.500px;line-height:32px;width:240px"><div class="row" style="justify-content:space-between"><b>Shipping</b><span id="psh"></span></div><div class="row" style="justify-content:space-between"><b>Total</b><b id="pto" style="font-size:17px"></b></div></div>
<div class="abs mut" style="left:28px;right:28px;top:622px;font-size:13px;line-height:21px">We kindly request payment before 07 Dec. Please use the invoice number as your payment reference. If you have any questions, contact your sales manager.</div></div>
<div class="abs" style="left:950px;top:98px;width:236px;font-size:13.500px;line-height:29px">${[['Draft Id','INV-1048'],['Customer','<span id="s1"></span>'],['Transit','<span id="s2"></span>'],['Manager','<span id="s3"></span>']].map(a=>`<div class="row" style="justify-content:space-between"><span class="mut">${a[0]}:</span><b style="font-weight:500">${a[1]}</b></div>`).join('')}<div class="mut">Add Note</div><div style="height:84px;border-radius:8px;background:#fff;border:1px solid #e6e8ee"></div></div></div>
<div class="modal" id="m1" style="left:300px;top:170px;width:680px;height:430px"><h3 class="abs" style="left:26px;top:22px;font-size:17px">Add Contact</h3><span class="abs" style="right:24px;top:22px">${ic('x')}</span>
<span class="lab" style="left:26px;top:66px">Select Customer</span><div class="inp" id="f1" style="left:26px;top:92px;width:304px"></div><span class="lab" style="left:350px;top:66px">Select Transit</span><div class="inp" id="f2" style="left:350px;top:92px;width:304px"></div>
<span class="lab" style="left:26px;top:150px">Sales Manager</span><div class="inp" id="f3" style="left:26px;top:176px;width:304px"></div><span class="lab" style="left:350px;top:150px">Reference</span><div class="inp ph" style="left:350px;top:176px;width:304px">Enter reference</div>
<span class="lab" style="left:26px;top:234px">Currency</span><div class="inp" style="left:26px;top:260px;width:196px">USD<span class="r">${ic('chevron-down','width:15px')}</span></div><span class="lab" style="left:242px;top:234px">Invoice Date</span><div class="inp" style="left:242px;top:260px;width:196px">30 Nov</div><span class="lab" style="left:458px;top:234px">Payment Term</span><div class="inp" style="left:458px;top:260px;width:196px">7<span class="r">days</span></div>
<div class="btn abs" id="s-1" style="left:284px;top:346px;width:112px;height:44px">${ic('save')}Save</div>
<div class="dd" id="d1" style="left:26px;top:138px;width:304px">${[CU[6],CU[2],CU[3],CU[1],CU[7]].map((c,i)=>`<div class="op" id="c${i}">${flag(c[1])}${c[0]}</div>`).join('')}</div></div>
<div class="modal" id="m2" style="left:262px;top:170px;width:760px;height:520px"><h3 class="abs" style="left:26px;top:20px;font-size:17px">Add Products</h3><span class="abs" style="right:24px;top:22px">${ic('x')}</span>
${[['Qty',26],['Model',112],['Price',470],['Total',618]].map(a=>`<span class="lab" style="left:${a[1]}px;top:62px">${a[0]}</span>`).join('')}
<div class="inp n" id="q" style="left:26px;top:90px;width:74px"></div><div class="inp" id="mo" style="left:112px;top:90px;width:344px"></div><div class="inp n" id="pr" style="left:470px;top:90px;width:120px"></div><b id="lt" class="abs n" style="left:618px;top:100px;font-size:15px;white-space:nowrap"></b>
<div class="abs" style="left:26px;top:164px;width:300px;height:210px;border-radius:12px;border:1px solid #e6e8ee;padding:18px"><h3 style="font-size:16px">Currency Exchange</h3><div class="mut" style="font-size:13px;margin-top:12px">Invoice total</div><b id="ex1" class="n" style="font-size:18px"></b><div class="mut" style="font-size:13px;margin-top:12px">In EUR</div><b id="ex2" class="n" style="font-size:18px;color:#3f63e6"></b></div>
<div class="abs n" style="left:440px;top:170px;width:290px;font-size:15px;line-height:42px"><div class="row" style="justify-content:space-between"><span>Subtotal</span><span id="z1"></span></div><div class="row" style="justify-content:space-between"><span>Shipping</span><span id="z2"></span></div><div class="row" style="justify-content:space-between"><span>Discount</span><span>$ 0.00</span></div><div class="row" style="justify-content:space-between;border-top:1px solid #e3e6ec;margin-top:8px;padding-top:8px"><b>Total</b><b id="z3" style="font-size:22px"></b></div></div>
<div class="btn abs" id="s-2" style="left:324px;top:440px;width:112px;height:44px">${ic('save')}Save</div>
<div class="dd" id="d2" style="left:112px;top:138px;width:500px">${PR.map((p,i)=>`<div class="op" id="p${i}">${p[0]}<span class="r mut" style="font-size:12.500px">${p[2]} in stock</span><b style="width:78px;text-align:right;font-weight:500">$ ${fmt(p[1])}</b></div>`).join('')}</div></div>`;
/* ---------- report ---------- */
const RX=[16,46,162,366,546,674,776,868],ALL=[{...NEW,s:'Paid'},...R];const prof=r=>r.t-r.cost-r.ship;
const RN=20,TA=ALL.slice(0,RN).reduce((a,r)=>a+r.t,0),TS=ALL.slice(0,RN).reduce((a,r)=>a+r.ship,0),TP=ALL.slice(0,RN).reduce((a,r)=>a+prof(r),0);
$('#rep').innerHTML=`<div class="ghost abs" style="left:226px;top:82px;width:96px">${ic('sliders-horizontal','width:15px')}Filter</div><div class="ghost abs mut" style="left:334px;top:82px;width:270px;border-radius:20px;border-color:#e2e4ea;justify-content:space-between;padding:0 14px">Search ${ic('search','width:15px')}</div><div class="btn abs" style="right:8px;top:82px;width:104px">${ic('download')}Export</div>
<div class="card" style="left:226px;top:136px;width:966px;height:1052px;overflow:hidden"><div class="th" style="top:0;height:46px;background:#f7f8fb">${['<i class="cb"></i>','Invoice','Client','Supplier','Amount','AWB','Shipping','Profit'].map((c,k)=>`<div style="left:${RX[k]}px">${c}</div>`).join('')}</div>
${ALL.slice(0,RN).map((r,i)=>`<div class="tr rr" style="top:${46+i*47.6}px;height:47.600px">${i?'':'<i id="rh" style="position:absolute;inset:0;background:#e6eefe"></i>'}${[`<i class="cb"></i>`,`<span style="color:#2f8a45">${ic('plane-takeoff','width:16px')}</span><b style="font-weight:500;color:#2c7a3f">${r.ref}</b>`,`${av(r.m,24)}<span style="color:#3f63e6;width:158px;overflow:hidden;text-overflow:ellipsis">${r.c[0]}</span>`,`<span style="border:1px solid #b9bec9;border-radius:8px;padding:2px 3px 2px 8px;font-size:12.500px;display:flex;gap:6px;align-items:center;background:#fff">${r.su[0].split(' ')[0]}<span class="bdg">${r.su[1]}</span></span>`,`<span class="n">${usd(r.t)}</span>`,`<span class="n" style="color:#3f63e6">${r.awb}</span>`,`<span class="n">$ ${fmt(r.ship)}</span>`,`<span class="pf n" ${i?'':'id="rp"'} style="transform-origin:0 50%">$ ${fmt(prof(r),0)}</span>`].map((c,k)=>`<div style="left:${RX[k]}px">${c}</div>`).join('')}</div>`).join('')}
<div class="abs n" id="rt" style="left:0;right:0;bottom:0;height:54px;background:#eef2fc;border-top:2px solid #cfd8f2;font-size:14px;font-weight:600"><span class="abs" style="left:18px;top:16px">Total</span><span class="abs" style="left:546px;top:16px" id="ra"></span><span class="abs" style="left:776px;top:16px">$ ${fmt(TS,0)}</span><span class="abs" style="left:868px;top:16px;color:#2c8a43" id="rpt"></span></div></div>`;
/* ---------- engine ---------- */
const cl=x=>Math.max(0,Math.min(1,x)),io=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,out=x=>1-Math.pow(1-x,3),back=x=>{const c=1.5;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const p=(t,a,d,e=out)=>e(cl((t-a)/d)),lerp=(a,b,k)=>a+(b-a)*k;
const at=(s,fx=.5,fy=.5)=>{let e=$(s),x=e.offsetWidth*fx,y=e.offsetHeight*fy;while(e&&e.id!='app'){x+=e.offsetLeft+(e.offsetParent?.clientLeft||0);y+=e.offsetTop+(e.offsetParent?.clientTop||0);e=e.offsetParent}return[x,y]};
const D=20,T={inv:4.5,nw:6.35,o1:7.35,p1:7.95,s1:8.7,o2:9.55,p2:10.2,s2:12.05,sv:12.95,ov:15.2,da:18.0};
const HOME=[1010,560];
const chart=i=>[226+14+CX(i),80+216+CY(DV[i])+42];
const C=[ // arrive time, travel time, position
[0,0,HOME],[1.35,.95,chart(9)],[2.45,1.0,chart(23)],[T.inv-.12,.95,at('#n-inv',.55)],[T.nw-.1,.75,at('#bnew')],
[T.o1-.1,.55,at('#f1',.6)],[T.p1-.08,.42,at('#c1',.55)],[T.s1-.1,.5,at('#s-1')],[T.o2-.1,.55,at('#mo',.6)],[T.p2-.08,.42,at('#p1',.5)],[T.s2-.1,.7,at('#s-2')],[T.sv-.1,.6,at('#bsave')],
[14.0,.6,[900,300]],[T.ov-.1,.75,at('#n-ov',.5)],[16.6,.8,[1010,300]],[T.da-.1,.85,at('#n-dash',.55)],[19.75,1.1,HOME]];
const CK=[T.inv,T.nw,T.o1,T.p1,T.s1,T.o2,T.p2,T.s2,T.sv,T.ov,T.da];
const K=[ // camera: start, dur, cx, cy, scale
[0,0,600,600,.86],[.35,1.2,760,360,1.32],[2.6,.9,600,600,.86],[3.6,.95,560,480,1.0],[4.75,1.0,709,430,1.12],[6.5,.9,640,385,1.5],[9.0,.7,642,430,1.3],[12.2,.7,745,420,1.18],[13.05,.9,709,400,1.12],[14.35,.9,590,600,.92],[15.35,.95,800,370,1.36],[16.75,.95,700,860,1.12],[17.55,.6,600,600,.86]];
const pl=(el,v)=>{el.style.opacity=v;el.style.visibility=v>0?'visible':'hidden'};
const type=(s,t,a,cps)=>s.slice(0,Math.max(0,Math.floor((t-a)*cps)));
function seek(t){
 // camera
 let c=K[0].slice(2);for(const k of K.slice(1)){const e=p(t,k[0],k[1],io);if(e>0)c=c.map((v,i)=>lerp(v,k[i+2],e))}
 let[cx,cy,s]=c;const L=540/s-28,HI=1228-540/s,cc=v=>L>=HI?600:Math.max(L,Math.min(HI,v));cx=cc(cx);cy=cc(cy);const ox=540-cx*s,oy=540-cy*s;
 $('#cam').style.transform=`translate(${ox}px,${oy}px) scale(${s})`;
 // cursor
 let q=C[0][2];for(const k of C.slice(1)){const e=p(t,k[0]-k[1],k[1],io);if(e>0){const b=Math.sin(Math.PI*e)*18;q=[lerp(q[0],k[2][0],e)+b*.4,lerp(q[1],k[2][1],e)-b]}}
 let pr=0,rp=null;for(const k of CK){if(t>=k-.1&&t<k+.12)pr=1-Math.abs((t-k)/.12);if(t>=k&&t<k+.45)rp=(t-k)/.45}
 const X=ox+q[0]*s,Y=oy+q[1]*s;$('#cur').style.transform=`translate(${X-7}px,${Y-3}px) scale(${1.15-.18*cl(pr)})`;
 $('#rip').style.transform=`translate(${X-30}px,${Y-30}px) scale(${rp==null?0:.3+rp})`;$('#rip').style.opacity=rp==null?0:1-rp;
 // pages
 const pgs=[['dash',-9,T.inv],['list',T.inv,T.nw],['inv',T.nw,T.sv],['list',T.sv,T.ov],['rep',T.ov,T.da],['dash',T.da,99]];
 let cur=pgs.find(g=>t>=g[1]&&t<g[2]);const en=cur[1]<0?1:.5+.5*p(t,cur[1],.3);
 for(const id of['dash','list','inv','rep']){const o=id==cur[0]?en:0;pl($('#'+id),o);$('#'+id).style.transform=`translateY(${id==cur[0]?(1-en)*14:0}px)`}
 $('#title').textContent={dash:'Dashboard',list:'Invoices',inv:'Invoice',rep:'Overview'}[cur[0]];
 const on={dash:['dash'],list:['sales','inv'],inv:['sales','inv'],rep:['rep','ov']}[cur[0]];
 for(const n of['dash','sales','rep']){const e=$('#n-'+n),a=on.includes(n);e.querySelector('.on').style.opacity=a?1:0;e.style.color=a?'#fff':''}
 for(const n of['inv','ov'])$('#n-'+n+' .sub').style.opacity=on.includes(n)?1:0;
 // dashboard: re-loads at the end and lands on frame 0
 const d=t<T.da?1:p(t,T.da+.1,1.35,io),d2=t<T.da?1:p(t,T.da+.25,1.3);
 $('#rev').textContent=usd(REV*d);$('#clr').setAttribute('width',66+866*d+8);$('#wr').textContent=usd(REV*.42*d2);$('#ps').textContent=fmt(18426*d2,0);$('#cn').textContent=usd(3240*d2);
 root.querySelectorAll('.tb').forEach(e=>e.style.width=e.dataset.v*2*d2+'%');root.querySelectorAll('.tp').forEach(e=>e.textContent=Math.round(e.dataset.v*d2)+'%');
 $('#ga').style.strokeDasharray=`${88*d2} 200`;$('#ga').style.opacity=d2>.01?1:0;$('#gp').textContent=Math.round(88*d2)+'%';
 const to=p(t,1.15,.25)*(1-p(t,2.75,.25));$('#tip').style.opacity=to;
 if(to>0){let xx=Math.max(CX(0),Math.min(CX(29),q[0]-240)),i=Math.round((xx-66)/(862/29));const f=(xx-66)/(862/29),i0=Math.min(28,Math.floor(f)),k=f-i0;
  // y on the bezier: x is monotone, solve u
  let a=0,b=1;for(let n=0;n<18;n++){const u=(a+b)/2,x=1.5*u*(1-u)*(1-u)+1.5*u*u*(1-u)+u*u*u;x<k?a=u:b=u}const yv=lerp(CY(DV[i0]),CY(DV[i0+1]),a*a*(3-2*a));
  $('#tl').setAttribute('d',`M${xx} ${yv}V262`);$('#td').setAttribute('cx',xx);$('#td').setAttribute('cy',yv);$('#tb').setAttribute('transform',`translate(${Math.min(870,xx)} ${Math.max(62,Math.min(yv,q[1]-312))})`);$('#t1').textContent=(i+1)+' Nov';$('#t2').textContent='$ '+fmt(DV[i],0)}
 // list
 const back2=t>=T.sv,ls=back2?T.sv:T.inv;root.querySelectorAll('.lr').forEach((e,i)=>{const o=p(t,ls+.08+i*(back2?.008:.028),.35);e.style.opacity=o;e.style.transform=`translateY(${(1-o)*12}px)`});
 const ni=back2?p(t,T.sv+.35,.5,io):0;$('#lrs').style.top=46*ni+'px';$('#nr').style.top=-46+46*ni+'px';$('#nr').style.opacity=ni;$('#nh').style.opacity=1-.55*p(t,T.sv+1.4,.6);
 const paid=t>T.sv+1.2;$('#ns').textContent=paid?'Paid':'Draft';$('#ns').className='st '+(paid?'Paid':'Draft');$('#ns').style.transform=`scale(${paid?.75+.25*p(t,T.sv+1.2,.4,back):1})`;$('#np').style.color=paid?'#2f8a45':'#9aa0ac';$('#np').style.transform=paid?`translate(${-10*(1-p(t,T.sv+1.2,.5))}px,${6*(1-p(t,T.sv+1.2,.5))}px)`:'';
 // modals
 const m1=p(t,T.nw+.28,.3)*(1-p(t,T.s1+.05,.22)),m2=p(t,T.s1+.32,.3)*(1-p(t,T.s2+.05,.22)),mm=Math.max(m1,m2);
 for(const[id,m]of[['#m1',m1],['#m2',m2]]){pl($(id),m);$(id).style.transform=`scale(${.95+.05*m})`}
 $('#paper').style.filter=mm>.01?`blur(${4*mm}px)`:'none';$('#paper').style.opacity=1-.35*mm;
 const dd=(id,a,b)=>{const o=p(t,a+.03,.2)*(1-p(t,b+.06,.14));pl($(id),o);$(id).style.transform=`scaleY(${.85+.15*o})`};dd('#d1',T.o1,T.p1);dd('#d2',T.o2,T.p2);
 const hov=(pre,n,sel,a)=>{for(let i=0;i<n;i++){const e=$('#'+pre+i),r=at('#'+pre+i,.5,0);e.classList.toggle('h',t>a&&q[1]>=r[1]&&q[1]<r[1]+44)}};hov('c',5,1,T.o1+.05);hov('p',4,1,T.o2+.05);
 const ch=`<span class="r">${ic('chevron-down','width:15px')}</span>`,pk=t>=T.p1+.05;
 $('#f1').innerHTML=(pk?flag('NL')+CU[2][0]:'<span class="ph">Select or type...</span>')+ch;$('#f1').style.borderColor=t>=T.o1&&t<T.p1+.2?'#3f74f3':'#dde0e7';
 const pk2=t>=T.p1+.22,pk3=t>=T.p1+.34;$('#f2').innerHTML=(pk2?'Corvane Freight':'<span class="ph">No transit company</span>')+ch;$('#f3').innerHTML=(pk3?av('Sofia',26)+'Sofia':'<span class="ph">Select manager</span>')+ch;
 const qt=t>=T.s1+.2;$('#pc').style.opacity=qt?1:0;$('#pc0').style.opacity=qt?0:1;$('#s1').textContent=qt?'Brightquay Retail':'–';$('#s2').textContent=qt?'Corvane Freight':'–';$('#s3').textContent=qt?'Sofia':'–';
 // products
 const mp=t>=T.p2+.05,qs=type('120',t,T.p2+.35,9),qv=mp?(+qs||1):1,price=mp?412:0;
 $('#q').textContent=(qs||'1');$('#q').style.borderColor=t>=T.p2+.25&&t<T.p2+.9?'#3f74f3':'#dde0e7';
 const ty=type('P12',t,T.o2+.1,10);$('#mo').innerHTML=(mp?PR[1][0]:ty?ty+'<i style="width:1.500px;height:18px;background:#3f74f3;margin-left:-7px"></i>':'<span class="ph">Select or type...</span>')+ch;$('#mo').style.borderColor=t>=T.o2&&t<T.p2+.2?'#3f74f3':'#dde0e7';
 $('#pr').textContent=mp?'412.00':'0.00';
 const st=mp?lerp(412,49440,p(t,T.p2+.5,.7)):0,sh=t>=T.p2+1.05?260:0,tt=st+sh;
 $('#lt').textContent=usd(st);$('#z1').textContent=usd(st);$('#z2').textContent=usd(sh);$('#z3').textContent=usd(tt);$('#ex1').textContent=usd(tt);$('#ex2').textContent='€ '+fmt(tt*.92);
 const ad=t>=T.s2+.15;$('#pl').style.opacity=ad?1:0;$('#pl0').style.opacity=ad?0:1;$('#psh').textContent=usd(ad?260:0);$('#pto').textContent=usd(ad?49700:0);
 // report
 root.querySelectorAll('.rr').forEach((e,i)=>{const o=p(t,T.ov+.1+i*.028,.35);e.style.opacity=o;e.style.transform=`translateY(${(1-o)*12}px)`});
 $('#rp').style.transform=`scale(${1+.16*Math.sin(Math.PI*cl((t-T.ov-1)/.5))})`;const r=p(t,T.ov+1.2,1);$('#ra').textContent='$ '+fmt(TA*r,0);$('#rpt').textContent='$ '+fmt(TP*r,0);
}
seek.data={R,NEW,ALL,prof,flag,usd,fmt,SH,REV,DV,CX,CY};return seek;

}
/* ---------- 2. the scroll behaviour ---------- */
// Seconds of the demo that belong to each text, in order. Each part starts where the last one stops.
const PARTS=[[0,3.55],[3.55,6.2],[6.2,11.65],[11.65,14.33],[14.33,17.5]];
const box=container.querySelector('#projectmix-demo'),view=box.querySelector('.pm-demo'),side=box.querySelector('.pm-side');
const steps=[...box.querySelectorAll('.pm-step')],btns=[...box.querySelectorAll('.pm-nav button')],bars=btns.map(b=>b.querySelector('b'));
const root=view.attachShadow({mode:'open'});root.innerHTML=`<style>${CSS}</style><div id="stage">${HTML}</div>`;
const stage=root.getElementById('stage'),calm=matchMedia('(prefers-reduced-motion:reduce)'),small=matchMedia('(max-width:820px)');
const copyArea=box.querySelector('.pm-steps'),copies=[...box.querySelectorAll('.pm-copy')];
// Match GSMfeed's gradual word reveal while preserving interactive keywords.
steps.forEach(s=>s.querySelectorAll('h2,p').forEach(el=>[...el.childNodes].forEach(n=>{
  if(n.nodeType===3){
    const f=document.createDocumentFragment();
    n.textContent.split(/([ \t\r\n]+)/).forEach(w=>{
      if(!w.trim()){f.append(w);return}
      const word=document.createElement('span');word.className='pm-word';word.textContent=w;f.append(word);
    });n.replaceWith(f);
  }else{const word=document.createElement('span');word.className='pm-word';n.replaceWith(word);word.append(n)}
})));
const captionWords=steps.map(s=>[...s.querySelectorAll('.pm-word')]);
// On phones the demo sits above the text, so it has to come first in the page.
const place=()=>small.matches?box.prepend(side):box.append(side);place();small.addEventListener('change',place,{signal:controller.signal});
const seek=makeDemo(root);
const resizeObserver=new ResizeObserver(()=>{stage.style.transform=`scale(${view.clientWidth/1080})`});resizeObserver.observe(view);
let now=0,step=0,last=0,seen=false,raf=0,drawn=-1,scrollTarget=0,manualTarget=null;
function pick(){
  // Keep mobile captions inside the reading area below the sticky demo.
  // Fade an outgoing caption before its parent pushes it under the demo.
  if(small.matches&&!calm.matches){
    const edge=side.getBoundingClientRect().bottom+12;
    copyArea.style.clipPath=`inset(${Math.max(0,edge-copyArea.getBoundingClientRect().top)}px 0 0)`;
  }else{
    copyArea.style.removeProperty('clip-path');
    copies.forEach(copy=>copy.style.removeProperty('opacity'));
  }
  const line=small.matches?side.getBoundingClientRect().bottom+innerHeight*.2:innerHeight/2;
  steps.forEach((s,i)=>{
    const heading=s.querySelector('h2');if(!heading)return;
    const from=innerHeight*(small.matches?.99:.86),to=small.matches?line+innerHeight*.05:innerHeight*.47;
    const progress=calm.matches||i===0?1:(from-heading.getBoundingClientRect().top)/(from-to);
    const count=Math.ceil(progress*captionWords[i].length);
    captionWords[i].forEach((word,j)=>word.classList.toggle('lit',j<count));
  });
  let best=0;steps.forEach((s,i)=>{if(s.getBoundingClientRect().top<=line)best=i});
  copies.forEach(copy=>{
    if(copy.classList.contains('pm-brand-copy'))return;
    if(calm.matches){copy.style.removeProperty('opacity');copy.style.removeProperty('transform');return}
    const r=copy.closest('.pm-step').getBoundingClientRect();
    const stickyTop=parseFloat(getComputedStyle(copy).top)||0;
    const pose=captionPose(r.top,r.bottom,stickyTop,innerHeight);
    copy.style.opacity=String(pose.opacity);
    copy.style.transform=`translateY(${pose.y}px)`;
  });
  step=best;steps.forEach((s,i)=>s.classList.toggle('pm-on',i===best));
  const active=steps[best].getBoundingClientRect();
  scrollTarget=demoTime(PARTS[best],active.top,active.height,line);
}
function frame(ms){
  raf=0;const dt=Math.min(.05,(ms-last)/1000||0);last=ms;const b=PARTS[step][1];
  const target=calm.matches?b:key?b:manualTarget??scrollTarget;
  back=target<now;
  now=calm.matches?target:followPlayhead(now,target,dt);
  if(now!==drawn){seek(now);chartTip();drawn=now;view.dataset.playhead=String(now);bars.forEach((e,i)=>{const[x,y]=PARTS[i];e.style.transform=`scaleX(${Math.max(0,Math.min(1,(now-x)/(y-x)))})`})}
  spot();
  if(seen&&now!==target)raf=requestAnimationFrame(frame);
}
let back=false;
/* ---------- 3. mouse over ---------- */
const D=seek.data,$$=s=>root.querySelector(s),hov=$$('#hov'),spotEl=$$('#spot');let key=null,chartX=null;
// Words on the left light up their part of the demo.
function spot(){const on=key&&now===PARTS[step][1]&&!back;if(on){const[x,y,w,h]=key.dataset.spot.split(',');Object.assign(spotEl.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})}spotEl.classList.toggle('on',!!on)}
box.querySelectorAll('.pm-key').forEach(k=>{const i=steps.indexOf(k.closest('.pm-step'));
  const on=()=>{if(i!==step)return;key?.classList.remove('pm-lit');key=k;k.classList.add('pm-lit');spot();wake()},off=()=>{if(key===k)key=null;k.classList.remove('pm-lit');spot();wake()};
  k.addEventListener('pointerenter',on);k.addEventListener('pointerleave',off);k.addEventListener('focus',on);k.addEventListener('blur',off)});
// The revenue chart follows the mouse.
function chartTip(){if(chartX==null)return;const f=Math.max(0,Math.min(29,(chartX-D.CX(0))/(D.CX(1)-D.CX(0)))),i=Math.round(f),x=D.CX(i),y=D.CY(D.DV[i]);
  $$('#tip').style.opacity=1;$$('#tl').setAttribute('d',`M${x} ${y}V262`);$$('#td').setAttribute('cx',x);$$('#td').setAttribute('cy',y);
  $$('#tb').setAttribute('transform',`translate(${Math.min(870,x)} ${Math.max(62,y)})`);$$('#t1').textContent=(i+1)+' Nov';$$('#t2').textContent='$ '+D.fmt(D.DV[i],0)}
const line=(a,b,c='')=>`<div class="row ${c}"><span>${a}</span><b>${b}</b></div>`;
function card(t){
  let e=t.closest('.rr');if(e){const r=D.ALL[[...root.querySelectorAll('.rr')].indexOf(e)];
    return`<div class="ttl"><b>${r.ref}</b></div>`+line('Sale',D.usd(r.t))+line('Supplier cost','– '+D.usd(r.cost))+line('Shipping','– '+D.usd(r.ship))+line('Profit',D.usd(D.prof(r)),'sum')}
  e=t.closest('.lr,#nr');if(e){const n=e.id==='nr',r=n?{...D.NEW,s:$$('#ns').textContent}:D.R[[...root.querySelectorAll('.lr')].indexOf(e)];
    return`<div class="ttl">${D.flag(r.c[1])}<b>${r.c[0]}</b></div>`+line('Invoice',r.ref)+line('Quantity',r.q+' units')+line('Price per unit',D.usd((r.t-r.ship)/r.q))+line('Status',r.s)+line('Total',D.usd(r.t),'sum')}
  e=t.closest('#ct .row');if(e){const n=e.querySelector('.tp'),v=+n.dataset.v,m=Object.keys(D.SH).find(k=>D.SH[k]===v);
    return`<div class="ttl"><b>${m}</b></div>`+line('Share of sales',v+'%')+line('Sales in Nov',D.usd(D.REV*v/100),'sum')}
}
function leave(){stage.classList.remove('mouse');view.classList.remove('pm-hover');view.style.removeProperty('--rx');view.style.removeProperty('--ry');hov.classList.remove('on');$$('#lrs').className='abs';if(chartX!=null){chartX=null;seek(now)}}
stage.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;
  const v=side.getBoundingClientRect(),w=view.offsetWidth,ux=(e.clientX-v.left-(side.offsetWidth-w)/2)/w,uy=(e.clientY-v.top)/w,t=e.target;
  stage.classList.add('mouse');view.classList.add('pm-hover');
  if(!calm.matches){view.style.setProperty('--ry',(ux-.5)*5+'deg');view.style.setProperty('--rx',(.5-uy)*5+'deg')}
  const c=$$('#chart'),cr=c.getBoundingClientRect(),was=chartX;chartX=t.closest('#chart')?(e.clientX-cr.left)/cr.width*940:null;
  if(chartX!=null)chartTip();else if(was!=null)seek(now);
  const f=t.closest('#list .pg span'),name=f&&f.textContent;$$('#lrs').className='abs'+(name==='Paid'||name==='Unpaid'?' f-'+name:'');
  const h=now===PARTS[step][1]||t.closest('.lr,.rr')?card(t):'';
  if(h){if(hov.dataset.h!==h){hov.innerHTML=h;hov.dataset.h=h}const X=ux*1080,Y=uy*1080,H=hov.offsetHeight;
    hov.style.transform=`translate(${X>720?X-326:X+26}px,${Math.max(12,Math.min(1068-H,Y+H+40>1080?Y-H-18:Y+22))}px)`}
  hov.classList.toggle('on',!!h)});
stage.addEventListener('pointerleave',leave);
// The main buttons and menu items inside the demo really work.
stage.addEventListener('click',e=>{for(const[s,i]of[['#n-dash',0],['#n-inv',1],['#bnew',2],['#s-2',3],['#bsave',3],['#n-ov',4]])if(e.target.closest(s))return btns[i].click()});
let lastScrollY=window.scrollY, scrollDirection=1;
const wake=()=>{if(seen&&!raf){last=performance.now();raf=requestAnimationFrame(frame)}};
window.addEventListener('scroll',()=>{
  const delta=window.scrollY-lastScrollY;lastScrollY=window.scrollY;
  const direction=Math.abs(delta)>.5?Math.sign(delta):scrollDirection;
  const rect=view.getBoundingClientRect();seen=rect.bottom>0&&rect.top<innerHeight;
  const area=box.getBoundingClientRect();
  if(area.bottom<0||area.top>innerHeight*2){seen=false;return}
  if(Math.abs(delta)>.5){
    manualTarget=null;
    key?.classList.remove('pm-lit');key=null;
    hov.classList.remove('on');
  }
  const previous=step;pick();
  if(seen&&!calm.matches&&(previous!==step||direction!==scrollDirection)){
    // Keep the playhead continuous on direction changes and chapter skips.
    key?.classList.remove('pm-lit');key=null;hov.classList.remove('on');
    if(view.animate)view.animate([{opacity:.8,transform:`translateY(${direction<0?-12:12}px)`},{opacity:1,transform:'translateY(0)'}],{duration:650,easing:'ease-out'});
    spot();
  }
  scrollDirection=direction;wake();
},{passive:true,signal:controller.signal});
window.addEventListener('resize',()=>{pick();wake()},{signal:controller.signal});
const intersectionObserver=new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;pick();wake()},{threshold:0.01});intersectionObserver.observe(view);
btns.forEach((b,i)=>b.addEventListener('click',()=>{const r=steps[i].getBoundingClientRect();
  const y=small.matches?r.top-side.getBoundingClientRect().bottom+1:r.top;
  if(i===step){manualTarget=now>PARTS[i][0]+.005?PARTS[i][0]:PARTS[i][1];wake()}else scrollBy({top:y,behavior:calm.matches?'auto':'smooth'})}));
box.classList.add('pm-ready');pick();now=calm.matches?PARTS[step][1]:scrollTarget;seek(now);

return () => {
 disposed = true; seen = false;
 controller.abort(); resizeObserver.disconnect(); intersectionObserver.disconnect();
 frames.forEach(id => window.cancelAnimationFrame(id)); frames.clear();
};
}
