/**
 * Defers execution of an async function by a specified delay
 * @param fn Async function to defer
 * @param delay Delay in milliseconds
 * @returns Promise that resolves with the result of the async function after the delay
 */
export const deferAsync = <T>(
  fn: () => Promise<T>,
  delay: number,
): Promise<T> => {
  return new Promise((resolve, reject) => {
    setTimeout(async () => {
      try {
        const result = await fn();
        resolve(result);
      } catch (error) {
        reject(error);
      }
    }, delay);
  });
};

/**
 * Creates a version of an async function that will be deferred by the specified delay when called
 * @param fn Async function to wrap
 * @param delay Delay in milliseconds
 * @returns Deferred async function
 */
export const createDeferredAsync = <T, Args extends unknown[]>(
  fn: (...args: Args) => Promise<T>,
  delay: number,
): ((...args: Args) => Promise<T>) => {
  return (...args: Args) => {
    return deferAsync(() => fn(...args), delay);
  };
};

/**
 * Takes a promise and returns a new promise that resolves after both
 * the original promise resolves and the specified delay has elapsed.
 * This allows for syntax like: defer(myFn(arg1, arg2), 1000).then(...)
 *
 * @param promise The promise to defer
 * @param delay Delay in milliseconds
 * @returns Promise that resolves with the result of the original promise after the delay
 */
export const defer = <T>(promise: Promise<T>, delay: number): Promise<T> => {
  return Promise.all([
    promise,
    new Promise<void>((resolve) => setTimeout(() => resolve(), delay)),
  ]).then(([result]) => result);
};

/**
 * Creates a wrapper function that will call the provided async function
 * and defer its result by the specified delay
 *
 * @param fn Function to wrap
 * @param delay Delay in milliseconds
 * @returns Function that returns a deferred promise
 */
export const withDefer = <T, Args extends unknown[]>(
  fn: (...args: Args) => Promise<T>,
  delay: number,
): ((...args: Args) => Promise<T>) => {
  return (...args: Args) => defer(fn(...args), delay);
};
