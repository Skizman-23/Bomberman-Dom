export class State {
  constructor(initialValue) {
    this.value = initialValue;
    this.listeners = [];
  }

  get() {
    return this.value;
  }

  set(newValue) {
    this.value = newValue;
    this.triggerListeners();
  }

  onChange(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((listener) => listener !== callback);
    };
  }

  triggerListeners() {
    this.listeners.forEach((callback) => {
      callback(this.value);
    });
  }
}
