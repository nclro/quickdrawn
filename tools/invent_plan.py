#!/usr/bin/env python3
"""Draw invented climbing walls, in the style of the plan of a gym made with a 3D drawing program.

Each wall is made of flat panels, some leaning back (slabs), some leaning out (overhangs), one of
them a roof on the second wall, with holes for the holds, quickdraws and anchors; it stands in a
room (concrete walls, beams, lights, mats) and is seen in perspective. Each wall has a line with a
branch; the second one also has two lines up to the same anchor, and a top rope. Nothing is taken
from a real wall: the images can be shown and published.

For each wall, the script writes in the output folder, as Quickdrawn's tests read them:
- <name>.png, the image;
- <name>.json, its reference tracing, in the format of the site of the club (each line: its
  anchor, then its quickdraws from the top, its disc and its branches), exact since the script
  placed every point;
- <name>.examples.json, the frame and the examples a user would give: 3 quickdraws, 3 anchors;
- <name>.profiles.json, the profiles of each line from the bottom up (dalle, vertical, dévers,
  dévers+, toit), from the angles of the panels under it: in `lines`, each change once, as the
  site gives them; in `stretches`, the profile of each stretch of each path, from its first
  quickdraw up, by the number of its line, followed by b for its branch (24, 24b). As in Quickdrawn,
  no stretch starts from the disc: a top rope, its anchor alone, has none, and no profile.

Usage:
    python3 tools/invent_plan.py <folder>   (the folder is created if missing)
"""
import argparse
import json
import math
import random
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageDraw

Vector = tuple[float, float, float]
Colour = tuple[int, int, int]

IMAGE_WIDTH, IMAGE_HEIGHT = 1700, 895
# Drawn this many times larger, then reduced: the edges come out smooth, as in a rendering.
SUPERSAMPLING = 3
# In metres: the wall stands on the floor (y = 0) in the plane z = 0, the camera faces it from z > 0.
CAMERA = (0.0, 2.6, 18.0)
# Pixels of the image for one metre seen at one metre; the row of the image at the height of the camera.
FOCAL = 975.0
HORIZON_ROW = 624.0

# The room around the wall, in metres.
ROOM_HALF_WIDTH = 13.5
CEILING_HEIGHT = 13.2
BACK_WALL = -0.6
# The room is drawn up to here, toward the camera: past the edges of the image.
ROOM_NEAR = 12.0
BEAM_STEP, BEAM_WIDTH, BEAM_BOTTOM = 3.0, 0.5, 12.4
LIGHT_WIDTH, LIGHT_LENGTH, LIGHT_STEP = 0.35, 2.0, 3.0
MAT_HALF_WIDTH, MAT_DEPTH, MAT_STEP, MAT_EDGE_DEPTH = 12.6, 7.0, 2.0, 0.4

CONCRETE: Colour = (128, 128, 128)
LEFT_WALL: Colour = (116, 116, 116)
RIGHT_WALL: Colour = (138, 138, 138)
CEILING: Colour = (64, 64, 66)
BEAM_FACE: Colour = (40, 40, 42)
BEAM_SIDE: Colour = (54, 54, 57)
CEILING_LIGHT: Colour = (236, 236, 232)
FLOOR: Colour = (94, 82, 66)
MATS: Colour = (82, 82, 84)
MAT_SEAM: Colour = (98, 98, 101)
MAT_EDGE: Colour = (112, 112, 114)
# The colours of the panels, by the letters of the designs, as seen on a vertical panel.
PANEL_COLOURS: dict[str, Colour] = {
    'C': (238, 232, 218),  # cream
    'L': (230, 210, 181),  # light wood
    'T': (220, 200, 173),  # tan
    'B': (167, 129, 92),  # brown
    'G': (162, 158, 148),  # grey
}
PANEL_EDGE: Colour = (96, 90, 80)
WALL_OUTLINE: Colour = (70, 66, 60)
# The light comes from the top left, in front of the wall: a panel's shade tells its angle.
LIGHT_DIRECTION = (-0.4, 0.6, 0.7)
SHADING = 0.3
# Two panels side by side in the same plane, of the same colour, show no edge between them.
SAME_PLANE_COSINE = math.cos(math.radians(1))

# The holes for the holds: a grid of small dots, darker than their panel.
INSERT_SPACING = 0.2
INSERT_SHADE = 0.86
INSERT_RADIUS = 0.55

# The lines: one about every metre, from the left; the quickdraws along each, from the floor up.
LINE_SPACING = 0.95
LINE_SPACING_JITTER = 0.15
LINE_LEAN = 0.04
POINT_JITTER = 0.04
EDGE_MARGIN = 0.55
FIRST_QUICKDRAW = 2.3
QUICKDRAW_SPACING = 0.95
SPACING_GROWTH = 0.025
SPACING_JITTER = 0.05
ANCHOR_BELOW_TOP = 0.45
LAST_QUICKDRAW_BELOW_ANCHOR = 0.7
# Where the disc of a line goes, in metres along it: under its first quickdraw, as on the site.
DISC_ALONG = 0.9
# A branch leaves its line at its middle quickdraw: from the next one up, it goes this far to the
# right of it, where the next line would be; that one is left out.
BRANCH_SHIFT = 0.8
# A line up to the anchor of the next one leans toward it below its last quickdraws: they end up
# this share of the way to the next line, still clear of its quickdraws.
SHARED_ANCHOR_LEAN_SHARE = 0.4
# How many of its quickdraws, at the top, lean toward the next line.
SHARED_ANCHOR_LEANING_QUICKDRAWS = 2
PATH_SAMPLES_PER_SEGMENT = 100

# The icons, drawn in pixels of a wall at its distance (z = 0), then scaled with the depth.
QUICKDRAW_HEIGHT = 21
ANCHOR_HEIGHT = 24
ICON_DARK: Colour = (22, 22, 22)
ICON_LIGHT: Colour = (150, 150, 150)
ICON_HALO: Colour = (246, 243, 236)
HALO_WIDTH = 1.0
# The examples are boxes this much larger than their icon, on each side, in pixels.
EXAMPLE_MARGIN = 2
CROP_MARGIN = 16

DOOR_WIDTH, DOOR_HEIGHT, DOOR_FRAME = 1.0, 2.1, 0.06
DOOR: Colour = (241, 239, 233)
DOOR_LINE: Colour = (110, 110, 110)
PLATE_WIDTH, PLATE_BOTTOM, PLATE_TOP = 0.22, 1.4, 2.1
PLATE: Colour = (250, 250, 250)

# The profiles of the site, by the angle of the panel from the vertical, in degrees (overhang > 0).
PROFILE_NAMES = [(-4, 'dalle'), (5, 'vertical'), (25, 'dévers'), (65, 'dévers+'), (math.inf, 'toit')]


@dataclass(frozen=True)
class Design:
    name: str
    seed: int
    # Across the wall, from the left: at each x, in metres, the profile of the wall from the floor up,
    # as segments (length in metres, angle in degrees: 0 vertical, < 0 slab, > 0 overhang, 90 roof).
    # The wall between two stations is made of flat triangles.
    stations: list[tuple[float, list[tuple[float, float]]]]
    # The colour of each panel, by the letters of PANEL_COLOURS: a row for each segment, the top one
    # first, with a letter for each space between two stations.
    colours: list[str]
    door_left: float
    # The line nearest this place, in metres, has a branch; never the last one, the branch goes right.
    branch_near: float
    # The line nearest this place, if any, goes up to the anchor of the next line, on its right: it
    # has no anchor of its own.
    shared_anchor_near: float | None = None
    # The line nearest this place, if any, is a top rope: its anchor, without any quickdraw.
    top_rope_near: float | None = None


LARGE_WALL = Design(
    name='plan-invente',
    seed=19,
    stations=[
        (-12.0, [(3.0, -7), (3.0, -7), (3.0, -7), (2.6, -7)]),
        (-9.0, [(3.0, -7), (3.0, -7), (3.0, -4), (2.8, 0)]),
        (-6.0, [(3.0, 0), (3.0, 0), (3.0, 0), (3.0, 0)]),
        (-3.5, [(3.0, 0), (3.0, 8), (3.0, 12), (2.6, 4)]),
        (-1.0, [(3.0, 0), (2.6, 18), (3.0, 30), (2.2, 12)]),
        (1.5, [(3.0, 0), (2.6, 22), (3.0, 38), (2.0, 15)]),
        (4.0, [(3.0, 0), (3.0, 12), (3.0, 20), (2.4, 6)]),
        (6.5, [(3.0, 0), (3.0, 0), (3.0, 6), (2.8, 6)]),
        (9.0, [(3.0, -4), (3.0, -4), (3.0, 0), (3.0, 0)]),
        (12.0, [(3.0, -4), (3.0, -4), (3.0, 0), (2.7, 0)]),
    ],
    colours=[
        'LTCLGBCBC',
        'LTCTLBCBC',
        'LTCLTBCBC',
        'LCCCCBCBC',
    ],
    door_left=-5.4,
    branch_near=7.8,
)

WITH_ROOF = Design(
    name='plan-invente-toit',
    seed=27,
    stations=[
        (-12.0, [(3.0, 0), (2.5, 0), (2.5, 0), (2.5, -5), (1.5, -5)]),
        (-8.5, [(3.0, -6), (2.5, -6), (2.5, -6), (2.5, 0), (1.5, 0)]),
        (-5.0, [(3.0, 0), (2.5, 0), (2.5, 8), (2.5, 14), (1.5, 6)]),
        (-2.0, [(4.0, 0), (2.5, 15), (1.5, 35), (3.5, 90), (2.0, 0)]),
        (2.5, [(4.0, 0), (2.5, 15), (1.5, 35), (3.5, 90), (2.0, 0)]),
        (5.5, [(3.0, 0), (2.5, 6), (2.5, 14), (2.5, 8), (1.5, 0)]),
        (8.5, [(3.0, 0), (2.5, 0), (2.5, 0), (2.5, 0), (1.5, 0)]),
        (12.0, [(3.0, -4), (2.5, -4), (2.5, 0), (2.5, 0), (1.5, 0)]),
    ],
    colours=[
        'CTLTLCC',
        'CTGBGCL',
        'CLCLCBL',
        'CLCCCBC',
        'CCCCCBC',
    ],
    door_left=6.4,
    branch_near=-6.5,
    shared_anchor_near=8.5,
    top_rope_near=11.5,
)


def plus(first: Vector, second: Vector) -> Vector:
    return (first[0] + second[0], first[1] + second[1], first[2] + second[2])


def minus(first: Vector, second: Vector) -> Vector:
    return (first[0] - second[0], first[1] - second[1], first[2] - second[2])


def times(vector: Vector, factor: float) -> Vector:
    return (vector[0] * factor, vector[1] * factor, vector[2] * factor)


def dot(first: Vector, second: Vector) -> float:
    return first[0] * second[0] + first[1] * second[1] + first[2] * second[2]


def cross(first: Vector, second: Vector) -> Vector:
    return (first[1] * second[2] - first[2] * second[1],
            first[2] * second[0] - first[0] * second[2],
            first[0] * second[1] - first[1] * second[0])


def normalised(vector: Vector) -> Vector:
    return times(vector, 1 / math.sqrt(dot(vector, vector)))


def project(point: Vector) -> tuple[float, float]:
    """Where a point of the room is in the image, in its pixels."""
    x, y, z = point
    depth = CAMERA[2] - z
    return IMAGE_WIDTH / 2 + FOCAL * (x - CAMERA[0]) / depth, HORIZON_ROW - FOCAL * (y - CAMERA[1]) / depth


def scale_at(point: Vector) -> float:
    """How much larger a thing is drawn at a point than on the plane of the wall."""
    return CAMERA[2] / (CAMERA[2] - point[2])


def profile_vertices(segments: list[tuple[float, float]]) -> list[tuple[float, float]]:
    """The corners of a profile, (height, distance out from the plane of the wall), from the floor up."""
    height = out = 0.0
    vertices = [(height, out)]
    for length, angle in segments:
        height += length * math.cos(math.radians(angle))
        out += length * math.sin(math.radians(angle))
        vertices.append((height, out))
    return vertices


@dataclass
class Facet:
    corners: tuple[Vector, Vector, Vector]
    # The corners as (station, corner of its profile): an edge is known by its two ends.
    corner_ids: tuple[tuple[int, int], ...]
    normal: Vector
    colour: Colour
    # Drawn from the farthest to the nearest.
    depth_order: float

    def angle(self) -> float:
        """Its angle from the vertical, in degrees: below 0 a slab, above 0 an overhang, 90 a roof."""
        return math.degrees(math.asin(-self.normal[1]))


class Wall:
    """The surface of a wall: between two stations, each segment of the profile makes two flat triangles."""

    def __init__(self, design: Design):
        self.xs = [x for x, _ in design.stations]
        self.segment_count = len(design.stations[0][1])
        self.vertices = [[(x, height, out) for height, out in profile_vertices(segments)] for x, segments in design.stations]
        bottom_first = list(reversed(design.colours))
        light = normalised(LIGHT_DIRECTION)
        self.facets: list[Facet] = []
        for station in range(len(self.xs) - 1):
            for segment in range(self.segment_count):
                base = PANEL_COLOURS[bottom_first[segment][station]]
                for ids in self.triangle_ids(station, segment):
                    corners = tuple(self.vertices[k][i] for k, i in ids)
                    normal = normalised(cross(minus(corners[1], corners[0]), minus(corners[2], corners[0])))
                    shade = 1 + SHADING * (dot(normal, light) - light[2])
                    colour = tuple(min(255, round(channel * shade)) for channel in base)
                    self.facets.append(Facet(corners, ids, normal, colour, sum(z for _, _, z in corners) / 3))

    def triangle_ids(self, station: int, segment: int) -> list[tuple[tuple[int, int], ...]]:
        """The two triangles of a panel, their corners turning the same way; the diagonal alternates, as on a faceted wall."""
        a, b, c, d = (station, segment), (station + 1, segment), (station + 1, segment + 1), (station, segment + 1)
        return [(a, b, c), (a, c, d)] if (station + segment) % 2 == 0 else [(a, b, d), (b, c, d)]

    def surface_point(self, x: float, rise: float) -> tuple[Vector, Facet]:
        """The point of the wall at x, and at a rise counted in segments of the profile from the floor, and its triangle."""
        station = max(index for index, station_x in enumerate(self.xs[:-1]) if station_x <= x)
        across = (x - self.xs[station]) / (self.xs[station + 1] - self.xs[station])
        segment = min(int(rise), self.segment_count - 1)
        up = rise - segment
        a, b = self.vertices[station][segment], self.vertices[station + 1][segment]
        c, d = self.vertices[station + 1][segment + 1], self.vertices[station][segment + 1]
        first = (station * self.segment_count + segment) * 2
        if (station + segment) % 2 == 0:
            if across >= up:
                return plus(a, plus(times(minus(b, a), across), times(minus(c, b), up))), self.facets[first]
            return plus(a, plus(times(minus(d, a), up), times(minus(c, d), across))), self.facets[first + 1]
        if across + up <= 1:
            return plus(a, plus(times(minus(b, a), across), times(minus(d, a), up))), self.facets[first]
        return plus(c, plus(times(minus(d, c), 1 - across), times(minus(b, c), 1 - up))), self.facets[first + 1]

    def edges_to_draw(self) -> dict[frozenset, tuple[Colour, list[Facet]]]:
        """The edges between panels of another colour or another plane, and around the wall."""
        facets_of_edge: dict[frozenset, list[Facet]] = {}
        for facet in self.facets:
            ids = facet.corner_ids
            for first, second in ((0, 1), (1, 2), (2, 0)):
                facets_of_edge.setdefault(frozenset((ids[first], ids[second])), []).append(facet)
        edges = {}
        for edge, facets in facets_of_edge.items():
            if len(facets) == 1:
                edges[edge] = (WALL_OUTLINE, facets)
            elif facets[0].colour != facets[1].colour or dot(facets[0].normal, facets[1].normal) < SAME_PLANE_COSINE:
                edges[edge] = (PANEL_EDGE, facets)
        return edges


@dataclass
class LinePath:
    """A path of a line on the wall: its quickdraws from the bottom, and its anchor."""
    quickdraws: list[Vector]
    anchor: Vector
    # The triangle of the wall under the middle of each stretch, from the first quickdraw up: it tells its profile.
    stretch_facets: list[Facet]
    # Where the ends of its stretches are, from its first quickdraw up to its anchor: x and rise on the wall.
    stretch_ends: list[tuple[float, float]]


class LineWalk:
    """A way up the wall, in the space of its stations: x drifts as it rises; what is along it, in metres."""

    def __init__(self, wall: Wall, x_at_rise):
        self.wall = wall
        self.x_at_rise = x_at_rise
        top = wall.segment_count
        self.rises = [index / PATH_SAMPLES_PER_SEGMENT for index in range(top * PATH_SAMPLES_PER_SEGMENT + 1)]
        points = [wall.surface_point(x_at_rise(rise), rise)[0] for rise in self.rises]
        self.along = [0.0]
        for below, above in zip(points, points[1:]):
            self.along.append(self.along[-1] + math.dist(below, above))

    def length(self) -> float:
        return self.along[-1]

    def rise_at(self, along: float) -> float:
        for index in range(1, len(self.along)):
            if self.along[index] >= along:
                share = (along - self.along[index - 1]) / (self.along[index] - self.along[index - 1])
                return self.rises[index - 1] + share * (self.rises[index] - self.rises[index - 1])
        return self.rises[-1]

    def point(self, along: float, jitter: float = 0.0) -> tuple[Vector, Facet]:
        rise = self.rise_at(along)
        x = min(max(self.x_at_rise(rise) + jitter, self.wall.xs[0]), self.wall.xs[-1])
        return self.wall.surface_point(x, rise)


def quickdraw_places(randomness: random.Random, start: float, count_before: int, end: float) -> list[float]:
    """Where the quickdraws go along a path, from a place on, a little further apart as they rise."""
    places = []
    along = start
    index = count_before
    while along <= end:
        places.append(along)
        along += QUICKDRAW_SPACING + SPACING_GROWTH * index + randomness.uniform(-SPACING_JITTER, SPACING_JITTER)
        index += 1
    return places


def line_paths(wall: Wall, design: Design, randomness: random.Random) -> list[tuple[LinePath, LinePath | None, Vector, int]]:
    """The lines, from the left: their main path, their branch if any, their disc, and where the branch leaves."""
    starts = []
    x = wall.xs[0] + EDGE_MARGIN
    while x <= wall.xs[-1] - EDGE_MARGIN:
        if not design.door_left - EDGE_MARGIN < x < design.door_left + DOOR_WIDTH + EDGE_MARGIN:
            starts.append(x + randomness.uniform(-LINE_SPACING_JITTER, LINE_SPACING_JITTER))
        x += LINE_SPACING
    # The branch goes right, where the next line was: that one makes room for it, so the last line cannot have one.
    branched = nearest_line(starts, design.branch_near, {len(starts) - 1})
    del starts[branched + 1]
    shared = None if design.shared_anchor_near is None else nearest_line(starts, design.shared_anchor_near, {branched, len(starts) - 1})
    sharing_anchor = set() if shared is None else {shared, shared + 1}
    top_rope = None if design.top_rope_near is None else nearest_line(starts, design.top_rope_near, {branched} | sharing_anchor)
    lines = []
    for index, start in enumerate(starts):
        lean = randomness.uniform(-LINE_LEAN, LINE_LEAN)
        walk = LineWalk(wall, lambda rise, start=start, lean=lean: start + lean * rise)
        anchor_along = walk.length() - ANCHOR_BELOW_TOP
        first = FIRST_QUICKDRAW + randomness.uniform(-SPACING_JITTER, SPACING_JITTER)
        places = [] if index == top_rope else quickdraw_places(randomness, first, 0, anchor_along - LAST_QUICKDRAW_BELOW_ANCHOR)
        jitters = [randomness.uniform(-POINT_JITTER, POINT_JITTER) for _ in places]
        if index == shared:
            leaning_from = len(places) - SHARED_ANCHOR_LEANING_QUICKDRAWS - 1
            shift = SHARED_ANCHOR_LEAN_SHARE * (starts[index + 1] - start)
            main = bent_path(wall, walk, start, lean, places, jitters, leaning_from, shift, randomness)
        else:
            main = path_along(walk, places, jitters, anchor_along)
        disc = walk.point(DISC_ALONG)[0]
        branch = None
        leaves_at = len(places) // 2
        if index == branched:
            branch = bent_path(wall, walk, start, lean, places, jitters, leaves_at, BRANCH_SHIFT, randomness)
        lines.append((main, branch, disc, leaves_at))
    if shared is not None:
        # Its own anchor is never drawn: it goes up to that of the next line, and its last stretch with it.
        own, following = lines[shared][0], lines[shared + 1][0]
        own.anchor = following.anchor
        (x_below, rise_below), (x_above, rise_above) = own.stretch_ends[-2], following.stretch_ends[-1]
        own.stretch_facets[-1] = wall.surface_point((x_below + x_above) / 2, (rise_below + rise_above) / 2)[1]
    return lines


def nearest_line(starts: list[float], place: float, left_out: set[int]) -> int:
    """The line that starts nearest a place, in metres, but those left out."""
    return min((index for index in range(len(starts)) if index not in left_out), key=lambda index: abs(starts[index] - place))


def path_along(walk: LineWalk, places: list[float], jitters: list[float], anchor_along: float) -> LinePath:
    quickdraws = [walk.point(along, jitter)[0] for along, jitter in zip(places, jitters)]
    return walked_path(walk, quickdraws, [*places, anchor_along])


def walked_path(walk: LineWalk, quickdraws: list[Vector], ends: list[float]) -> LinePath:
    """
    A path along a way, with its quickdraws: its stretches go between the places along it at ends, from its first
    quickdraw up to its anchor. A top rope, its anchor alone, has none.
    """
    facets = [walk.point((below + above) / 2)[1] for below, above in zip(ends, ends[1:])]
    rises = [walk.rise_at(along) for along in ends]
    return LinePath(quickdraws, walk.point(ends[-1])[0], facets, [(walk.x_at_rise(rise), rise) for rise in rises])


def bent_path(wall: Wall, walk: LineWalk, start: float, lean: float, places: list[float], jitters: list[float],
              leaves_at: int, shift: float, randomness: random.Random) -> LinePath:
    """
    A path that leaves its line after the quickdraw at leaves_at, to go on `shift` metres to its right: the
    quickdraws of the line up to there, then its own, up to its anchor. The line starts at `start` and leans by
    `lean`; its quickdraws are at `places` along it, each moved aside by its jitter.
    """
    # A negative index would count from the top, and bend the path at the wrong quickdraw without a word.
    if not 0 <= leaves_at < len(places) - 1:
        raise ValueError(f'a path cannot leave its line after quickdraw {leaves_at}: the line has {len(places)} quickdraws')
    leave_rise = walk.rise_at(places[leaves_at])
    next_rise = walk.rise_at(places[leaves_at + 1])

    def x_at_rise(rise: float) -> float:
        share = min(max((rise - leave_rise) / (next_rise - leave_rise), 0.0), 1.0)
        return start + lean * rise + shift * share * share * (3 - 2 * share)

    bent_walk = LineWalk(wall, x_at_rise)
    anchor_along = bent_walk.length() - ANCHOR_BELOW_TOP
    own = quickdraw_places(randomness, places[leaves_at + 1], leaves_at + 1, anchor_along - LAST_QUICKDRAW_BELOW_ANCHOR)
    kept = [walk.point(along, jitter)[0] for along, jitter in zip(places[:leaves_at + 1], jitters)]
    own_points = [bent_walk.point(along, randomness.uniform(-POINT_JITTER, POINT_JITTER))[0] for along in own]
    # Up to where it leaves, the bent way is that of the line: the places along both are the same.
    return walked_path(bent_walk, kept + own_points, [*places[:leaves_at + 1], *own, anchor_along])


class Canvas:
    """The image, drawn larger, then reduced."""

    def __init__(self):
        self.image = Image.new('RGB', (IMAGE_WIDTH * SUPERSAMPLING, IMAGE_HEIGHT * SUPERSAMPLING), CONCRETE)
        self.draw = ImageDraw.Draw(self.image)

    def at(self, place: tuple[float, float]) -> tuple[float, float]:
        return place[0] * SUPERSAMPLING, place[1] * SUPERSAMPLING

    def polygon(self, corners: list[Vector], colour: Colour) -> None:
        self.draw.polygon([self.at(project(corner)) for corner in corners], fill=colour)

    def line(self, ends: list[Vector], colour: Colour, width: float) -> None:
        self.draw.line([self.at(project(end)) for end in ends], fill=colour, width=max(1, round(width * SUPERSAMPLING)))

    def dot(self, centre: Vector, radius: float, colour: Colour) -> None:
        x, y = self.at(project(centre))
        size = radius * SUPERSAMPLING * scale_at(centre)
        self.draw.ellipse((x - size, y - size, x + size, y + size), fill=colour)

    def reduced(self) -> Image.Image:
        return self.image.resize((IMAGE_WIDTH, IMAGE_HEIGHT), Image.Resampling.LANCZOS)


def draw_room(canvas: Canvas) -> None:
    """The concrete walls, the ceiling with its beams and lights, the floor with its mats."""
    half, high, back, near = ROOM_HALF_WIDTH, CEILING_HEIGHT, BACK_WALL, ROOM_NEAR
    canvas.polygon([(-half, 0, back), (-half, 0, near), (-half, high, near), (-half, high, back)], LEFT_WALL)
    canvas.polygon([(half, 0, back), (half, 0, near), (half, high, near), (half, high, back)], RIGHT_WALL)
    canvas.polygon([(-half, high, back), (half, high, back), (half, high, near), (-half, high, near)], CEILING)
    beams = [-half + 0.75 + index * BEAM_STEP for index in range(round(2 * half / BEAM_STEP))]
    for left in beams[:-1]:
        middle = left + BEAM_STEP / 2 - LIGHT_WIDTH / 2
        z = back + 0.9
        while z < near:
            canvas.polygon([(middle, high, z), (middle + LIGHT_WIDTH, high, z),
                            (middle + LIGHT_WIDTH, high, z + LIGHT_LENGTH), (middle, high, z + LIGHT_LENGTH)], CEILING_LIGHT)
            z += LIGHT_STEP
    for left in beams:
        right = left + BEAM_WIDTH
        sides = [(left, CAMERA[0] < left), (right, CAMERA[0] > right)]
        for side_x, _ in sorted(sides, key=lambda side: side[1]):
            canvas.polygon([(side_x, BEAM_BOTTOM, back), (side_x, high, back), (side_x, high, near), (side_x, BEAM_BOTTOM, near)], BEAM_SIDE)
        canvas.polygon([(left, BEAM_BOTTOM, back), (right, BEAM_BOTTOM, back), (right, BEAM_BOTTOM, near), (left, BEAM_BOTTOM, near)], BEAM_FACE)
    canvas.polygon([(-half, 0, back), (half, 0, back), (half, 0, near), (-half, 0, near)], FLOOR)
    mat_front = MAT_DEPTH + MAT_EDGE_DEPTH
    canvas.polygon([(-MAT_HALF_WIDTH, 0, back), (MAT_HALF_WIDTH, 0, back), (MAT_HALF_WIDTH, 0, mat_front), (-MAT_HALF_WIDTH, 0, mat_front)], MAT_EDGE)
    canvas.polygon([(-MAT_HALF_WIDTH, 0, back), (MAT_HALF_WIDTH, 0, back), (MAT_HALF_WIDTH, 0, MAT_DEPTH), (-MAT_HALF_WIDTH, 0, MAT_DEPTH)], MATS)
    x = -MAT_HALF_WIDTH + MAT_STEP
    while x < MAT_HALF_WIDTH:
        canvas.line([(x, 0, back), (x, 0, MAT_DEPTH)], MAT_SEAM, 1)
        x += MAT_STEP
    canvas.line([(-MAT_HALF_WIDTH, 0, MAT_DEPTH / 2), (MAT_HALF_WIDTH, 0, MAT_DEPTH / 2)], MAT_SEAM, 1)


def insert_dots(wall: Wall) -> dict[int, list[Vector]]:
    """The holes for the holds, a grid on each panel, by the triangle they are on."""
    dots: dict[int, list[Vector]] = {}
    for station in range(len(wall.xs) - 1):
        width = wall.xs[station + 1] - wall.xs[station]
        for segment in range(wall.segment_count):
            length = math.dist(wall.vertices[station][segment], wall.vertices[station][segment + 1])
            across_count, up_count = max(1, round(width / INSERT_SPACING)), max(1, round(length / INSERT_SPACING))
            for across in range(across_count):
                for up in range(up_count):
                    x = wall.xs[station] + width * (across + 0.5) / across_count
                    point, facet = wall.surface_point(x, segment + (up + 0.5) / up_count)
                    dots.setdefault(id(facet), []).append(point)
    return dots


def draw_wall(canvas: Canvas, wall: Wall) -> None:
    """The panels from the farthest, each with its holes and its edges."""
    dots = insert_dots(wall)
    edges = wall.edges_to_draw()
    for facet in sorted(wall.facets, key=lambda facet: facet.depth_order):
        canvas.polygon(list(facet.corners), facet.colour)
        dot_colour = tuple(round(channel * INSERT_SHADE) for channel in facet.colour)
        for point in dots.get(id(facet), []):
            canvas.dot(point, INSERT_RADIUS, dot_colour)
        for edge, (colour, facets) in edges.items():
            if facet in facets:
                first, second = [wall.vertices[station][corner] for station, corner in edge]
                canvas.line([first, second], colour, 1)


def draw_door_and_plates(canvas: Canvas, wall: Wall, design: Design) -> None:
    """A door at the foot of the wall, and two white plates: things that are neither quickdraws nor anchors."""
    first_height = wall.vertices[0][1][1]

    def on_wall(x: float, height: float) -> Vector:
        return wall.surface_point(x, height / first_height)[0]

    left, right = design.door_left, design.door_left + DOOR_WIDTH
    canvas.polygon([on_wall(left, 0), on_wall(right, 0), on_wall(right, DOOR_HEIGHT), on_wall(left, DOOR_HEIGHT)], DOOR)
    for inset in (0, DOOR_FRAME):
        corners = [on_wall(left + inset, 0), on_wall(right - inset, 0), on_wall(right - inset, DOOR_HEIGHT - inset),
                   on_wall(left + inset, DOOR_HEIGHT - inset), on_wall(left + inset, 0)]
        canvas.line(corners, DOOR_LINE, 1)
    canvas.dot(on_wall(right - 4 * DOOR_FRAME, DOOR_HEIGHT / 2), 1.2, DOOR_LINE)
    for plate_left in (wall.xs[0] + 0.25, wall.xs[-1] - 0.25 - PLATE_WIDTH):
        corners = [on_wall(plate_left, PLATE_BOTTOM), on_wall(plate_left + PLATE_WIDTH, PLATE_BOTTOM),
                   on_wall(plate_left + PLATE_WIDTH, PLATE_TOP), on_wall(plate_left, PLATE_TOP)]
        canvas.polygon(corners, PLATE)
        canvas.line([*corners, corners[0]], DOOR_LINE, 1)


def icon_strokes(kind: str) -> list[tuple[str, tuple[float, ...], float]]:
    """The strokes of an icon, in pixels of the wall, from its top: (shape, place, width; 0 to fill)."""
    if kind == 'quickdraw':
        return [
            ('ellipse', (-1.8, -0.5, 1.8, 5.5), 1.0),
            ('ellipse', (-1.4, -0.4, 1.4, 2.4), 0),
            ('rectangle', (-1.1, 4.5, 1.1, 13.0), 0),
            ('ellipse', (-2.4, 12.5, 2.4, 21.0), 1.3),
        ]
    return [
        ('ellipse', (-6.0, -0.5, -3.0, 2.5), 0),
        ('ellipse', (2.0, -0.5, 5.0, 2.5), 0),
        ('line', (-4.5, 1.0, -0.5, 13.0), 2.4),
        ('line', (3.5, 1.0, 1.5, 13.0), 2.4),
        ('ellipse', (-2.0, 11.5, 3.0, 17.0), 1.4),
        ('ellipse', (-2.2, 16.0, 2.6, 24.0), 1.3),
    ]


def draw_icon(canvas: Canvas, kind: str, top: Vector) -> None:
    """A quickdraw or an anchor hanging from a point of the wall: dark, with a light edge, as on a plan."""
    x, y = canvas.at(project(top))
    size = SUPERSAMPLING * scale_at(top)
    # The light edge first, a little larger on the outside, then the dark shape over it.
    for colour, grow in ((ICON_HALO, HALO_WIDTH), (ICON_DARK, 0.0)):
        for shape, (left, upper, right, lower), width in icon_strokes(kind):
            pen = max(1, round(size * (width + grow)))
            if shape == 'line':
                canvas.draw.line([x + size * left, y + size * upper, x + size * right, y + size * lower], fill=colour, width=pen)
                continue
            box = [x + size * (left - grow / 2), y + size * (upper - grow / 2), x + size * (right + grow / 2), y + size * (lower + grow / 2)]
            if width > 0:
                canvas.draw.ellipse(box, outline=colour, width=pen)
            elif shape == 'ellipse':
                canvas.draw.ellipse(box, fill=colour)
            else:
                canvas.draw.rectangle(box, fill=colour)
    if kind == 'quickdraw':
        canvas.draw.rectangle([x - size * 1.1, y + size * 8, x + size * 1.1, y + size * 9], fill=ICON_LIGHT)


def icon_centre(kind: str, top: Vector) -> tuple[int, int]:
    """The middle of an icon in the image, rounded: where the reference places the point."""
    x, y = project(top)
    height = QUICKDRAW_HEIGHT if kind == 'quickdraw' else ANCHOR_HEIGHT
    return round(x), round(y + scale_at(top) * height / 2)


def icon_box(kind: str, top: Vector) -> dict:
    """The box of an icon in the image, a little larger: an example as a user would draw it."""
    scale = scale_at(top)
    strokes = icon_strokes(kind)
    width = max(place[2] for _, place, _ in strokes) - min(place[0] for _, place, _ in strokes)
    height = QUICKDRAW_HEIGHT if kind == 'quickdraw' else ANCHOR_HEIGHT
    x, y = icon_centre(kind, top)
    return {'kind': kind, 'centre': {'x': x, 'y': y},
            'size': {'width': round(scale * width) + 2 * EXAMPLE_MARGIN, 'height': round(scale * height) + 2 * EXAMPLE_MARGIN}}


def profile_name(angle: float) -> str:
    return next(name for limit, name in PROFILE_NAMES if angle < limit)


def stretch_profile_names(path: LinePath) -> list[str]:
    """The profile of each stretch of a path, from its first quickdraw up: that of the panel under its middle."""
    return [profile_name(facet.angle()) for facet in path.stretch_facets]


def profiles_of(path: LinePath) -> list[str]:
    """The profiles of a line from the bottom up: those of its stretches, each change once."""
    names = []
    for name in stretch_profile_names(path):
        if not names or names[-1] != name:
            names.append(name)
    return names


def wall_crop(wall: Wall) -> list[int]:
    """The frame of the wall in the image, [left, top, width, height], with a margin, within the image."""
    places = [project(corner) for facet in wall.facets for corner in facet.corners]
    left = max(0, math.floor(min(x for x, _ in places)) - CROP_MARGIN)
    top = max(0, math.floor(min(y for _, y in places)) - CROP_MARGIN)
    right = min(IMAGE_WIDTH, math.ceil(max(x for x, _ in places)) + CROP_MARGIN)
    bottom = min(IMAGE_HEIGHT, math.ceil(max(y for _, y in places)) + CROP_MARGIN)
    return [left, top, right - left, bottom - top]


def invent(design: Design, folder: Path) -> None:
    randomness = random.Random(design.seed)
    wall = Wall(design)
    lines = line_paths(wall, design, randomness)
    canvas = Canvas()
    draw_room(canvas)
    draw_wall(canvas, wall)
    draw_door_and_plates(canvas, wall, design)
    paths = [path for main, branch, _, _ in lines for path in (main, branch) if path is not None]
    for path in paths:
        for quickdraw in path.quickdraws:
            draw_icon(canvas, 'quickdraw', quickdraw)
    # An anchor two lines go up to is drawn once.
    for anchor in {path.anchor: None for path in paths}:
        draw_icon(canvas, 'anchor', anchor)
    canvas.reduced().save(folder / f'{design.name}.png')

    tracing = {}
    profiles = {}
    stretch_profiles = {}
    anchor_names: dict[Vector, str] = {}
    for index, (main, branch, disc, leaves_at) in enumerate(lines):
        number = str(index + 1)
        # An anchor two lines go up to takes the lower number.
        anchor_names.setdefault(main.anchor, number)
        entry = {
            'points': [icon_centre('anchor', main.anchor), *(icon_centre('quickdraw', point) for point in reversed(main.quickdraws))],
            'disque': [round(coordinate) for coordinate in project(disc)],
            'moulinette': not main.quickdraws,
            'relais': anchor_names[main.anchor],
        }
        stretch_profiles[number] = stretch_profile_names(main)
        if branch is not None:
            own = branch.quickdraws[leaves_at + 1:]
            entry['branches'] = [{
                'relais': f'{number}b',
                'points': [icon_centre('anchor', branch.anchor), *(icon_centre('quickdraw', point) for point in reversed(own)),
                           icon_centre('quickdraw', main.quickdraws[leaves_at])],
            }]
            stretch_profiles[f'{number}b'] = stretch_profile_names(branch)
        tracing[number] = entry
        profiles[number] = profiles_of(main)
    crop = wall_crop(wall)
    write_json(folder / f'{design.name}.json', {'image': f'{design.name}.png', 'taille': [IMAGE_WIDTH, IMAGE_HEIGHT], 'cadrage': crop, 'lignes': tracing})
    write_json(folder / f'{design.name}.profiles.json', {'lines': profiles, 'stretches': stretch_profiles})
    write_json(folder / f'{design.name}.examples.json', {
        'framing': {'quarterTurns': 0, 'straightening': 0,
                    'crop': {'left': crop[0] - IMAGE_WIDTH / 2, 'top': crop[1] - IMAGE_HEIGHT / 2, 'width': crop[2], 'height': crop[3]}},
        'examples': example_boxes(lines),
    })
    quickdraw_count = len({quickdraw for path in paths for quickdraw in path.quickdraws})
    anchor_count = len({path.anchor for path in paths})
    print(f'{design.name}: {len(lines)} lines, {quickdraw_count} quickdraws, {anchor_count} anchors')


def example_boxes(lines: list[tuple[LinePath, LinePath | None, Vector, int]]) -> list[dict]:
    """
    Three quickdraws and three anchors, from the left, the middle and the right of the wall, as a user would pick them.
    A quickdraw is taken from the next line that has some, past a top-rope line.
    """
    count = len(lines)
    quickdraws = [next(main.quickdraws for main, _, _, _ in lines[index:] if main.quickdraws) for index in (count // 4, count // 2, 3 * count // 4)]
    anchors = [lines[index][0].anchor for index in (count // 5, count // 2 + 1, 4 * count // 5)]
    return ([icon_box('quickdraw', points[len(points) // 2]) for points in quickdraws]
            + [icon_box('anchor', anchor) for anchor in anchors])


def write_json(path: Path, content: dict) -> None:
    path.write_text(json.dumps(content, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def main() -> None:
    parser = argparse.ArgumentParser(description='Draw invented climbing walls, with their reference tracings.')
    parser.add_argument('folder', type=Path, help='where to write the images and their files')
    folder = parser.parse_args().folder
    folder.mkdir(parents=True, exist_ok=True)
    for design in (LARGE_WALL, WITH_ROOF):
        invent(design, folder)


if __name__ == '__main__':
    main()
