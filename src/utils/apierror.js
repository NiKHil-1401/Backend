class Apierror extends Error {
  constructor(
    statuscode,
    message = "something went worng",
    errors = [],
    stack = ""
  ) {
    super(message);
    this.data = null;
    this.statuscode = statuscode;
    this.message = message;
    this.success = false;
    this.errors = errors;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export {Apierror}