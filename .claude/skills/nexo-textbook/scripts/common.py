import base64, inspect, os
HERE = os.path.dirname(os.path.abspath(__file__))

def img(name):
    """Embeds <work>/img/u<N>/<name>.jpg; the unit comes from the calling file's name (u<N>.py)."""
    caller = inspect.stack()[1].filename
    unit = os.path.splitext(os.path.basename(caller))[0]
    with open(os.path.join(os.path.dirname(caller), 'img', unit, name + '.jpg'), 'rb') as f:
        return 'data:image/jpeg;base64,' + base64.b64encode(f.read()).decode()
