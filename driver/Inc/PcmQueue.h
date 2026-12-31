// PICHET DECK. Interleaved 48 kHz stereo PCM16, four bytes per frame.
// Access serialized externally. This part is also compiled by the host tests.
#pragma once
#include <string.h>

struct PcmQueue {
    enum : unsigned { Frame = 4, Capacity = 4800 * Frame }; // 100 ms upper bound
    unsigned char bytes[Capacity];
    unsigned front, used;

    void Reset() { front = used = 0; }

    void Push(const unsigned char* src, unsigned count) {
        if (!count || count % Frame) return;
        if (count >= Capacity) {
            src += count - Capacity;
            count = Capacity;
            Reset();
        }
        if (count > Capacity - used) {
            const unsigned dropped = used + count - Capacity;
            front = (front + dropped) % Capacity;
            used -= dropped;
        }
        const unsigned tail = (front + used) % Capacity;
        const unsigned first = count < Capacity - tail ? count : Capacity - tail;
        memcpy(bytes + tail, src, first);
        if (count > first) memcpy(bytes, src + first, count - first);
        used += count;
    }

    void Pull(unsigned char* dst, unsigned count) {
        const unsigned aligned = count - count % Frame;
        const unsigned n = aligned < used ? aligned : used;
        const unsigned first = n < Capacity - front ? n : Capacity - front;
        if (first) memcpy(dst, bytes + front, first);
        if (n > first) memcpy(dst + first, bytes, n - first);
        if (count > n) memset(dst + n, 0, count - n);
        front = (front + n) % Capacity;
        used -= n;
    }
};

