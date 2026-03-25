function get_result_row_bucket(result) {
  const tolerance_match = (result?.toleranceMatch ?? false) === true;
  const equal_lowest = (result?.equalLowestPrice ?? false) === true;
  const equal_any = (result?.equalAnyPrice ?? false) === true;
  if (tolerance_match === true) {
    return "tolerance";
  }
  if (equal_any === true && equal_lowest === false) {
    return "yellow";
  }
  if (equal_any === false && equal_lowest === false) {
    return "red";
  }
  return "normal";
}

function bucket_to_row_class(bucket) {
  if (bucket === "tolerance") {
    return "row-warn-tolerance";
  }
  if (bucket === "yellow") {
    return "row-warn-yellow";
  }
  if (bucket === "red") {
    return "row-warn-red";
  }
  return "";
}

function sanitize_route_filename(route_key) {
  const raw = String(route_key || "_unknown");
  const safe = raw.replace(/[^a-z0-9-_]/gi, "_");
  return safe || "_unknown";
}

function group_results_by_route_key(results) {
  const map = new Map();
  for (const r of results) {
    if (!r || r === false) {
      continue;
    }
    const route_key = r.routeKey ?? "_unknown";
    if (!map.has(route_key)) {
      map.set(route_key, []);
    }
    map.get(route_key).push(r);
  }
  return map;
}

function count_bucket_stats(valid_results) {
  const counts = {
    normal: 0,
    yellow: 0,
    red: 0,
    tolerance: 0,
  };
  for (const r of valid_results) {
    const bucket = get_result_row_bucket(r);
    counts[bucket] += 1;
  }
  return counts;
}

module.exports = {
  get_result_row_bucket,
  bucket_to_row_class,
  sanitize_route_filename,
  group_results_by_route_key,
  count_bucket_stats,
};
