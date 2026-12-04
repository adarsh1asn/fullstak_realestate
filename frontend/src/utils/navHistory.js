const STORAGE_KEY = 'pf_nav_stack';
const MAX_STACK = 50;

let lastNavWasPop = false;

export function markPopNavigation() {
  lastNavWasPop = true;
}

export function readNavStack() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeNavStack(stack) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stack.slice(-MAX_STACK)));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

export function recordRoute(fullPath) {
  const stack = readNavStack();
  const isPop = lastNavWasPop;
  lastNavWasPop = false;

  if (stack.length === 0) {
    writeNavStack([fullPath]);
    return;
  }

  if (stack[stack.length - 1] === fullPath) {
    return;
  }

  if (isPop && stack.length >= 2 && stack[stack.length - 2] === fullPath) {
    stack.pop();
    writeNavStack(stack);
    return;
  }

  stack.push(fullPath);
  writeNavStack(stack);
}

export function hasPreviousInAppRoute() {
  const stack = readNavStack();
  if (stack.length > 1) return true;
  if (typeof document !== 'undefined' && document.referrer) {
    return document.referrer.startsWith(window.location.origin);
  }
  return false;
}
