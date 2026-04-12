let inGuard = 0;
let globalHandler = (error, _isFatal) => {
  throw error;
};

const errorUtils = {
  setGlobalHandler(handler) {
    globalHandler = handler;
  },
  getGlobalHandler() {
    return globalHandler;
  },
  reportError(error) {
    globalHandler(error, false);
  },
  reportFatalError(error) {
    globalHandler(error, true);
  },
  applyWithGuard(fn, context, args) {
    try {
      inGuard += 1;
      return fn.apply(context, args);
    } catch (error) {
      errorUtils.reportError(error);
      return null;
    } finally {
      inGuard -= 1;
    }
  },
  applyWithGuardIfNeeded(fn, context, args) {
    if (errorUtils.inGuard()) {
      return fn.apply(context, args);
    }

    return errorUtils.applyWithGuard(fn, context, args);
  },
  inGuard() {
    return inGuard > 0;
  },
  guard(fn, name, context) {
    if (typeof fn !== "function") {
      return null;
    }

    const guardName = name ?? fn.name ?? "<generated guard>";

    return function guarded(...args) {
      return errorUtils.applyWithGuard(fn, context ?? this, args, null, guardName);
    };
  },
};

global.ErrorUtils = errorUtils;

module.exports = errorUtils;
