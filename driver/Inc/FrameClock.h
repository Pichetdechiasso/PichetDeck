#pragma once
// WaveRT positions are in bytes. Integrate time in 100 ns units and carry
// fractional frames, never a partial left/right sample pair.
struct FrameClock {
    unsigned bytes;
    unsigned fraction;
    static FrameClock Advance(unsigned long long ticks, unsigned previous) {
        constexpr unsigned Scale = 10000000;
        // Bound position work after a suspended machine or a stalled client.
        if (ticks > 600ULL * Scale) ticks = 600ULL * Scale;
        const auto numerator = ticks * 48000ULL + previous;
        return {static_cast<unsigned>((numerator / Scale) * 4),
                static_cast<unsigned>(numerator % Scale)};
    }
};
