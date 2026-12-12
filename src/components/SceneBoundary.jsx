import { Component } from "react";

export default class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.warn("3D scene unavailable, keeping CSS fallback.", error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}