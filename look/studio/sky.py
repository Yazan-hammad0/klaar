"""Four skies, painted by numbers: evening, night, clear morning, grey wind. Light and picture in one."""
import numpy as np
from scipy.ndimage import map_coordinates
from ground import noise, lin

MOODS = {"evening": dict(sun=(-60, 11)), "night": dict(sun=(-46, -20)), "morning": dict(sun=(-94, 20)), "misty": dict(sun=(70, 28))}


def toward(az, el):
    a, e = np.radians(az), np.radians(el); return np.array([np.sin(a) * np.cos(e), np.cos(a) * np.cos(e), np.sin(e)])


def make(mood, h=1024):
    w = 2 * h; th = (np.arange(h) + .5) / h * np.pi; ph = (np.arange(w) + .5) / w * 2 * np.pi; th, ph = np.meshgrid(th, ph, indexing="ij")
    d = np.stack([np.sin(ph) * np.sin(th), np.cos(ph) * np.sin(th), np.cos(th)], -1); z = d[..., 2]; up = np.clip(z, 0, 1); s = toward(*MOODS[mood]["sun"]); mu = d @ s
    A, B = noise(1024, 5, 5, 6, .52), noise(1024, 9, 8, 5, .55)
    def layer(k, dx=0., dy=0., m=A, stretch=(1, 1)):
        q = np.maximum(up, .012) + .06; x, y = d[..., 0] / q * k * stretch[0] + dx, d[..., 1] / q * k * stretch[1] + dy; return map_coordinates(m, [y % 1 * 1024, x % 1 * 1024], order=1, mode="wrap")
    g = lambda a, p: np.clip(a, 0, 1)[..., None] ** p
    if mood == "evening":
        c = lin("#2F5C93") * .9 * g(up, .9) + lin("#8FA9C4") * .75 * (1 - g(up, .55)); low = np.exp(-up / .13)[..., None]; side = np.clip(mu * .5 + .5, 0, 1)[..., None]
        c = c * (1 - low * .75) + low * (lin("#FFB45E") * 1.5 * side ** 3 + lin("#D98C78") * .55 * (1 - side)); c += lin("#FFC67A") * 2.2 * np.exp((mu - 1) * 40)[..., None] + lin("#FFE2B0") * 5 * np.exp((mu - 1) * 600)[..., None]
        n = layer(.10, .2, .1, stretch=(1, .55)) + .35 * layer(.31, .5, .3, B, (1, .6)); den = np.clip((n - .02) * 1.5, 0, 1) * np.clip(up / .05, 0, 1); lee = layer(.10, .2 - s[0] * .02, .1 - s[1] * .02, stretch=(1, .55)); lit = np.clip(.45 + (n - lee) * 1.6, 0, 1)[..., None]
        cloud = lin("#5F5A73") * .55 + lit * (lin("#FF9E57") * 1.7 * side ** 1.5 + lin("#E8B7A6") * .5); c = c * (1 - den[..., None] * .92) + cloud * den[..., None] * .92
        c += lin("#FFD9A0") * 9500 * (mu > np.cos(np.radians(.75)))[..., None]; ground = lin("#6A5B50") * .25
    elif mood == "night":
        glow = np.exp(-up / .16)[..., None]; side = np.clip(d[..., 1] * .5 + .5, 0, 1)[..., None]; c = lin("#141B2B") * .16 + glow * (lin("#C98B5A") * .085 * side + lin("#3C5A78") * .05)
        n = layer(.09, .4, .1) + .5 * layer(.28, .1, .7, B); c = c * (1 + .40 * np.clip(n, -1, 1.5))[..., None]; ground = lin("#20242C") * .05
    elif mood == "morning":
        c = lin("#3E7FC4") * .95 * g(up, .7) + lin("#9CC4E8") * .9 * (1 - g(up, .5)); low = np.exp(-up / .12)[..., None]
        c = c * (1 - low * .6) + low * lin("#E4EEF4") * .95; c += lin("#FFF0D4") * .7 * np.exp((mu - 1) * 30)[..., None] + lin("#FFF6E4") * 3 * np.exp((mu - 1) * 600)[..., None]
        n = layer(.12, .6, .4, stretch=(1, .4)) + .5 * layer(.36, .2, .8, B, (1, .45)); den = np.clip((n - .25) * .9, 0, 1) * np.clip(up / .08, 0, 1); c = c * (1 - den[..., None] * .6) + lin("#F4F5F6") * 1.05 * den[..., None] * .6
        c += lin("#FFF1DE") * 8000 * (mu > np.cos(np.radians(.75)))[..., None]; ground = lin("#77746C") * .28
    else:
        c = lin("#AEB6BC") * .95 * (1 - .35 * g(up, .8)) + lin("#D9DAD6") * .35 * np.exp(-up / .10)[..., None]
        n = layer(.13, .7, .2, stretch=(.55, 1)) + .55 * layer(.37, .3, .9, B, (.55, 1)); v = np.clip(.5 + .42 * n, 0, 1)[..., None]; c = c * (.52 + .85 * v) * (1 - .06 * v * np.array([1, .3, -.4])); c += lin("#F1EBDD") * .9 * np.exp((mu - 1) * 9)[..., None] * v; ground = lin("#7C7F80") * .3
    f = np.clip(-z / .02, 0, 1)[..., None]; return (np.maximum(c, 0) * (1 - f) + ground * f).astype(np.float32)
