/** A clock frozen at the given time. */
export function fixedClock(iso) {
    const frozen = new Date(iso);
    return () => new Date(frozen);
}
//# sourceMappingURL=clock.js.map