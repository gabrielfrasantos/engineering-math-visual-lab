// If the sensor is healthy, its reading is in range.
const auto inRange = math::Abs(reading) <= limit;

// Contrapositive: out of range proves a fault.
if (!inRange)
    return Health::faulty;

// The converse has no proof: in range proves nothing.
return Health::unknown;
