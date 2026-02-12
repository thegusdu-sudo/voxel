export class ExponentialSmoothingFilter {
    constructor(alpha = 0.5) {
        this.alpha = alpha;
        this.prevValue = null;
    }

    filter(value) {
        if (this.prevValue === null) {
            this.prevValue = value;
            return value;
        }

        const smoothed = this.prevValue * (1 - this.alpha) + value * this.alpha;
        this.prevValue = smoothed;
        return smoothed;
    }

    reset() {
        this.prevValue = null;
    }
}

export class Vec3Smoothing {
    constructor(alpha = 0.2) { // Lower alpha = more smoothing, more latency
        this.xFilter = new ExponentialSmoothingFilter(alpha);
        this.yFilter = new ExponentialSmoothingFilter(alpha);
        this.zFilter = new ExponentialSmoothingFilter(alpha);
    }

    filter(vec3) { // {x, y, z} or {x, y}
        return {
            x: this.xFilter.filter(vec3.x),
            y: this.yFilter.filter(vec3.y),
            z: vec3.z !== undefined ? this.zFilter.filter(vec3.z) : 0
        };
    }
}
