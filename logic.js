/**
 * Module 1: Attendance Calculation Engine
 *
 * Plain JavaScript functions for calculating attendance percentage,
 * skippable classes, and classes required to reach a target percentage.
 *
 * Assumptions per project data rules:
 * - Whole-number class counts
 * - 0 <= a <= h
 * - Target percentage t between 1 and 99
 */

/**
 * Returns the attendance percentage.
 *
 * @param {number} a - Classes attended.
 * @param {number} h - Total classes held.
 * @returns {number|null} Attendance percentage, or null if h === 0.
 */
function percent(a, h) {
  if (h === 0) {
    return null;
  }
  return (a / h) * 100;
}

/**
 * Calculates how many additional classes the student can miss while
 * maintaining the target attendance percentage.
 *
 * @param {number} a - Classes attended.
 * @param {number} h - Total classes held.
 * @param {number} t - Target percentage (1 to 99).
 * @returns {number} Number of classes that can be skipped (>= 0).
 */
function canSkip(a, h, t) {
  return Math.max(0, Math.floor((100 * a - t * h) / t));
}

/**
 * Calculates how many consecutive classes the student must attend to
 * reach the target attendance percentage.
 *
 * @param {number} a - Classes attended.
 * @param {number} h - Total classes held.
 * @param {number} t - Target percentage (1 to 99).
 * @returns {number} Number of consecutive classes required (>= 0).
 */
function mustAttend(a, h, t) {
  return Math.max(0, Math.ceil((t * h - 100 * a) / (100 - t)));
}
