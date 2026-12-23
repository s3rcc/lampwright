"""The colourman's shelf: the black and the few pigments every picture of the woodcut pack is printed with."""
import numpy as np

INK = np.array([29, 17, 16], np.float32)
PIGMENT = {
    'paper': '#f2e2b8', 'stone': '#b3a68f', 'slate': '#76727a', 'tan': '#cf9f62', 'brown': '#96592b', 'ochre': '#dc9a2e', 'straw': '#f0c65c',
    'orange': '#d9651f', 'red': '#b32d1c', 'madder': '#7f1a1b', 'rose': '#d98379', 'violet': '#74508f', 'lilac': '#b795c0', 'azure': '#2d629c',
    'sky': '#82b4c9', 'verdigris': '#4a8c78', 'mint': '#9ccaa9', 'green': '#5c8234', 'leaf': '#9db04c',
}
NAMES = list(PIGMENT)
RGB = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in PIGMENT.values()], np.float32)


def lab(c):
    """OKLab: distances in it are close to what an eye calls 'the nearest colour'"""
    c = np.clip(c / 255, 0, 1) ** 2.2
    m = np.stack([c @ np.array(k, np.float32) for k in ((0.4122, 0.5363, 0.0515), (0.2119, 0.6807, 0.1074), (0.0883, 0.2817, 0.63))], -1)
    m = np.cbrt(m)
    return np.stack([m @ np.array(k, np.float32) for k in ((0.2105, 0.7936, -0.0041), (1.978, -2.4286, 0.4506), (0.026, 0.7828, -0.8087))], -1)


PLAB = lab(RGB)
