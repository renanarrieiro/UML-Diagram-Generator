from pathlib import Path
import base64
import json
import zlib

from asgiref.wsgi import WsgiToAsgi
from flask import Flask, jsonify, render_template, request

BASE_DIR = Path(__file__).resolve().parent.parent
flask_app = Flask(
    __name__,
    template_folder=str(BASE_DIR / "templates"),
    static_folder=str(BASE_DIR / "static"),
)

@flask_app.route("/")
def index():
    return render_template('index.html')

@flask_app.route('/parse-diagram', methods=['POST'])
def parse_diagram():
    """Parse PlantUML code and extract participants, messages and elements"""
    try:
        data = request.json
        code = data.get('code', '')

        participants, messages, elements = parse_plantuml_code(code)

        return jsonify({
            'success': True,
            'participants': participants,
            'messages': messages,
            'elements': elements
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@flask_app.route('/generate-diagram', methods=['POST'])
def generate_diagram():
    """Generate UML sequence diagram based on input data"""
    try:
        data = request.json
        participants = data.get('participants', [])
        messages = data.get('messages', [])
        elements = data.get('elements', [])  # New: additional elements like notes, fragments
        theme = data.get('theme', '')  # Theme selection

        # Generate diagram in PlantUML format
        diagram_code = generate_sequence_diagram(participants, messages, elements, theme)

        # Generate image URL for rendering
        image_url = generate_plantuml_url(diagram_code)

        return jsonify({
            'success': True,
            'diagram': diagram_code,
            'image_url': image_url
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

def parse_plantuml_code(code):
    """Parse PlantUML code and extract participants, messages and elements"""
    import re

    participants = []
    messages = []
    elements = []
    order_counter = 0
    pending_activations = {}  # Track activations that come before messages

    lines = code.strip().split('\n')

    for line in lines:
        line = line.strip()

        # Skip empty lines and uml tags
        if not line or line in ['@startuml', '@enduml']:
            continue

        # Parse participant
        participant_match = re.match(r'participant\s+"([^"]+)"', line)
        if participant_match:
            participant_name = participant_match.group(1)
            if participant_name not in participants:
                participants.append(participant_name)
            continue

        # Parse loop
        loop_match = re.match(r'loop\s+(.+)', line, re.IGNORECASE)
        if loop_match:
            elements.append({
                'elementType': 'loop',
                'condition': loop_match.group(1),
                'order': order_counter
            })
            order_counter += 1
            continue

        # Parse alt
        alt_match = re.match(r'alt\s+(.+)', line, re.IGNORECASE)
        if alt_match:
            elements.append({
                'elementType': 'alt',
                'condition': alt_match.group(1),
                'order': order_counter
            })
            order_counter += 1
            continue

        # Parse opt
        opt_match = re.match(r'opt\s+(.+)', line, re.IGNORECASE)
        if opt_match:
            elements.append({
                'elementType': 'opt',
                'condition': opt_match.group(1),
                'order': order_counter
            })
            order_counter += 1
            continue

        # Parse else
        else_match = re.match(r'else\s*(.*)', line, re.IGNORECASE)
        if else_match:
            condition = else_match.group(1) if else_match.group(1) else ''
            elements.append({
                'elementType': 'else',
                'condition': condition,
                'order': order_counter
            })
            order_counter += 1
            continue

        # Parse par
        if line.lower() == 'par':
            elements.append({
                'elementType': 'par',
                'order': order_counter
            })
            order_counter += 1
            continue

        # Parse break
        break_match = re.match(r'break\s+(.+)', line, re.IGNORECASE)
        if break_match:
            elements.append({
                'elementType': 'break',
                'condition': break_match.group(1),
                'order': order_counter
            })
            order_counter += 1
            continue

        # Parse end
        if line.lower() == 'end':
            elements.append({
                'elementType': 'end',
                'order': order_counter
            })
            order_counter += 1
            continue

        # Parse divider/separator
        divider_match = re.match(r'==\s*(.+?)\s*==$', line)
        if divider_match:
            elements.append({
                'elementType': 'divider',
                'text': divider_match.group(1),
                'order': order_counter
            })
            order_counter += 1
            continue

        # Parse note
        note_match = re.match(r'note\s+(left|right|over)\s+of\s+"([^"]+)"\s*:\s*(.+)', line, re.IGNORECASE)
        if note_match:
            elements.append({
                'elementType': 'note',
                'position': note_match.group(1),
                'participant': note_match.group(2),
                'text': note_match.group(3),
                'order': order_counter
            })
            order_counter += 1
            continue

        # Parse activate command
        activate_match = re.match(r'activate\s+"([^"]+)"', line, re.IGNORECASE)
        if activate_match:
            participant = activate_match.group(1)
            # Try to find the last message with this participant as destination
            found = False
            for msg in reversed(messages):
                if msg['to'] == participant:
                    msg['activate'] = True
                    found = True
                    break
            # If not found, store as pending activation for next message from this participant
            if not found:
                pending_activations[participant] = True
            continue

        # Parse deactivate command
        deactivate_match = re.match(r'deactivate\s+"([^"]+)"', line, re.IGNORECASE)
        if deactivate_match:
            participant = deactivate_match.group(1)
            # Find the last message with this participant as source and mark it for deactivation
            for msg in reversed(messages):
                if msg['from'] == participant:
                    msg['deactivate'] = True
                    break
            continue

        # Parse messages with arrows
        # Patterns: "A" -> "B": text, "A" ->> "B": text, "A" --> "B": text
        message_match = re.match(r'"([^"]+)"\s*(->|-->>|-->|->>)\s*"([^"]+)"\s*:\s*(.+)', line)
        if message_match:
            from_actor = message_match.group(1)
            arrow = message_match.group(2)
            to_actor = message_match.group(3)
            text = message_match.group(4)

            # Add participants if not already in list
            if from_actor not in participants:
                participants.append(from_actor)
            if to_actor not in participants:
                participants.append(to_actor)

            # Determine message type
            if arrow == '->':
                msg_type = 'sync'
            elif arrow in ['->>','-->>']:
                msg_type = 'async'
            elif arrow == '-->':
                msg_type = 'return'
            else:
                msg_type = 'sync'

            # Check if there's a pending activation for the source
            activate_source = pending_activations.pop(from_actor, False)

            messages.append({
                'from': from_actor,
                'to': to_actor,
                'text': text,
                'type': msg_type,
                'order': order_counter,
                'activateSource': activate_source,
                'activate': False,
                'deactivate': False
            })
            order_counter += 1

    return participants, messages, elements

def get_theme_styles(theme):
    """Return skinparam styles for each theme"""
    themes = {
        'material': """
skinparam backgroundColor #FAFAFA
skinparam sequence {
    ArrowColor #0277BD
    ActorBorderColor #0277BD
    LifeLineBorderColor #0277BD
    LifeLineBackgroundColor #0277BD
    ParticipantBorderColor #0277BD
    ParticipantBackgroundColor #E1F5FE
    ParticipantFontColor #01579B
    ActorBackgroundColor #E1F5FE
    ActorFontColor #01579B
}""",
        'bluegray': """
skinparam backgroundColor #ECEFF1
skinparam sequence {
    ArrowColor #455A64
    ActorBorderColor #455A64
    LifeLineBorderColor #455A64
    LifeLineBackgroundColor #455A64
    ParticipantBorderColor #455A64
    ParticipantBackgroundColor #CFD8DC
    ParticipantFontColor #263238
    ActorBackgroundColor #CFD8DC
    ActorFontColor #263238
}""",
        'superhero': """
skinparam backgroundColor #20374C
skinparam sequence {
    ArrowColor #DF691A
    ActorBorderColor #DF691A
    LifeLineBorderColor #DF691A
    LifeLineBackgroundColor #DF691A
    ParticipantBorderColor #DF691A
    ParticipantBackgroundColor #5BC0DE
    ParticipantFontColor #FFFFFF
    ActorBackgroundColor #5BC0DE
    ActorFontColor #FFFFFF
}""",
        'sketchy': """
skinparam handwritten true
skinparam backgroundColor #FFFEF7
skinparam sequence {
    ArrowColor #333333
    ActorBorderColor #333333
    LifeLineBorderColor #333333
    LifeLineBackgroundColor #666666
    ParticipantBorderColor #333333
    ParticipantBackgroundColor #FFFACD
    ParticipantFontColor #000000
    ActorBackgroundColor #FFFACD
    ActorFontColor #000000
}""",
        'vibrant': """
skinparam backgroundColor #FFFFFF
skinparam sequence {
    ArrowColor #FF1744
    ActorBorderColor #651FFF
    LifeLineBorderColor #651FFF
    LifeLineBackgroundColor #651FFF
    ParticipantBorderColor #00E676
    ParticipantBackgroundColor #FFEA00
    ParticipantFontColor #000000
    ActorBackgroundColor #00E5FF
    ActorFontColor #000000
}""",
        'plain': """
skinparam monochrome true
skinparam backgroundColor #FFFFFF""",
    }
    return themes.get(theme, '')

def generate_sequence_diagram(participants, messages, elements=None, theme=''):
    """Generate a text-based sequence diagram with support for additional elements"""
    lines = []
    elements = elements or []

    # Add title
    lines.append("@startuml")

    # Add theme styles if specified
    if theme:
        theme_styles = get_theme_styles(theme)
        if theme_styles:
            lines.append(theme_styles)

    # Add participants
    for participant in participants:
        lines.append(f"participant \"{participant}\"")

    lines.append("")

    # Combine messages and elements, sort by order
    all_items = []

    for idx, message in enumerate(messages):
        all_items.append({
            'type': 'message',
            'order': message.get('order', idx),
            'data': message
        })

    for idx, element in enumerate(elements):
        all_items.append({
            'type': 'element',
            'order': element.get('order', len(messages) + idx),
            'data': element
        })

    # Sort by order
    all_items.sort(key=lambda x: x['order'])

    # Generate PlantUML code
    for item in all_items:
        if item['type'] == 'message':
            message = item['data']
            from_actor = message.get('from')
            to_actor = message.get('to')
            text = message.get('text', '')
            message_type = message.get('type', 'sync')
            activate_source = message.get('activateSource', False)
            activate = message.get('activate', False)
            deactivate = message.get('deactivate', False)

            # Handle source activation (before message)
            if activate_source:
                lines.append(f"activate \"{from_actor}\"")

            # Determine arrow type
            if message_type == 'sync':
                arrow = '->'
            elif message_type == 'async':
                arrow = '->>'
            elif message_type == 'return':
                arrow = '-->'
            elif message_type == 'create':
                arrow = '->'
                lines.append(f"create \"{to_actor}\"")
            elif message_type == 'destroy':
                arrow = '->'
            else:
                arrow = '->'

            # Add message
            if from_actor == to_actor:
                lines.append(f"\"{from_actor}\" -> \"{to_actor}\": {text}")
            else:
                lines.append(f"\"{from_actor}\" {arrow} \"{to_actor}\": {text}")

            # Handle activation
            if activate:
                lines.append(f"activate \"{to_actor}\"")

            if deactivate:
                lines.append(f"deactivate \"{from_actor}\"")

            # Handle destroy
            if message_type == 'destroy':
                lines.append(f"destroy \"{to_actor}\"")

        elif item['type'] == 'element':
            element = item['data']
            element_type = element.get('elementType')

            if element_type == 'note':
                position = element.get('position', 'right')
                participant = element.get('participant', '')
                text = element.get('text', '')
                lines.append(f"note {position} of \"{participant}\": {text}")

            elif element_type == 'alt':
                condition = element.get('condition', '')
                lines.append(f"alt {condition}")

            elif element_type == 'else':
                condition = element.get('condition', '')
                if condition:
                    lines.append(f"else {condition}")
                else:
                    lines.append("else")

            elif element_type == 'end':
                lines.append("end")

            elif element_type == 'opt':
                condition = element.get('condition', '')
                lines.append(f"opt {condition}")

            elif element_type == 'loop':
                condition = element.get('condition', '')
                lines.append(f"loop {condition}")

            elif element_type == 'par':
                lines.append("par")

            elif element_type == 'break':
                condition = element.get('condition', '')
                lines.append(f"break {condition}")

            elif element_type == 'divider':
                text = element.get('text', '')
                lines.append(f"== {text} ==")

    lines.append("@enduml")

    return '\n'.join(lines)

def plantuml_encode(text):
    """Encode text for PlantUML URL"""
    # Compress with zlib
    compressed = zlib.compress(text.encode('utf-8'))[2:-4]

    # Encode in PlantUML format
    plantuml_alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
    encoded = ''

    for i in range(0, len(compressed), 3):
        if i + 2 < len(compressed):
            b1, b2, b3 = compressed[i], compressed[i + 1], compressed[i + 2]
            encoded += plantuml_alphabet[(b1 >> 2) & 0x3F]
            encoded += plantuml_alphabet[((b1 & 0x3) << 4) | ((b2 >> 4) & 0xF)]
            encoded += plantuml_alphabet[((b2 & 0xF) << 2) | ((b3 >> 6) & 0x3)]
            encoded += plantuml_alphabet[b3 & 0x3F]
        elif i + 1 < len(compressed):
            b1, b2 = compressed[i], compressed[i + 1]
            encoded += plantuml_alphabet[(b1 >> 2) & 0x3F]
            encoded += plantuml_alphabet[((b1 & 0x3) << 4) | ((b2 >> 4) & 0xF)]
            encoded += plantuml_alphabet[((b2 & 0xF) << 2)]
        else:
            b1 = compressed[i]
            encoded += plantuml_alphabet[(b1 >> 2) & 0x3F]
            encoded += plantuml_alphabet[(b1 & 0x3) << 4]

    return encoded

def generate_plantuml_url(plantuml_code):
    """Generate PlantUML image URL from PlantUML code"""
    encoded = plantuml_encode(plantuml_code)

    # List of PlantUML servers (fallback options)
    servers = [
        f"https://kroki.io/plantuml/png/{encoded}",
        f"http://www.plantuml.com/plantuml/png/{encoded}",
        f"https://plantuml.com/plantuml/png/{encoded}"
    ]

    # Try to generate locally first if plantuml is available
    try:
        import subprocess
        import tempfile
        import os

        # Check if plantuml is installed
        result = subprocess.run(['which', 'plantuml'],
                              capture_output=True,
                              text=True,
                              timeout=2)

        if result.returncode == 0:
            # PlantUML is installed, generate locally
            with tempfile.NamedTemporaryFile(mode='w', suffix='.puml', delete=False) as f:
                f.write(plantuml_code)
                puml_file = f.name

            try:
                output_file = puml_file.replace('.puml', '.png')
                subprocess.run(['plantuml', '-tpng', puml_file],
                             check=True,
                             timeout=10,
                             capture_output=True)

                # Read the generated image and encode as base64
                if os.path.exists(output_file):
                    import base64
                    with open(output_file, 'rb') as img:
                        img_data = base64.b64encode(img.read()).decode()

                    # Clean up
                    os.unlink(puml_file)
                    os.unlink(output_file)

                    return f"data:image/png;base64,{img_data}"
            except:
                # Clean up on error
                if os.path.exists(puml_file):
                    os.unlink(puml_file)
                if os.path.exists(output_file):
                    os.unlink(output_file)
    except:
        pass

    # Fallback to Kroki.io (more reliable than plantuml.com)
    return servers[0]

app = WsgiToAsgi(flask_app)

if __name__ == '__main__':
    flask_app.run(debug=True, host='127.0.0.1', port=8080)
