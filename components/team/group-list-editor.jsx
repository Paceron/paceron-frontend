import { useState } from 'react';
import { View } from 'react-native';
import { CreateGroupModal } from './create-group-modal.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { ListRow } from '../shared/list-row.jsx';
import { Button } from '../shared/button.jsx';

// Lista de grupos de un equipo en el paso "Grupos" del wizard de creación
// (create-team-screen.jsx, sobre datos en borrador — el equipo todavía no
// existe). El grupo principal primero (fila fija, sin botón eliminar — el
// backend lo crea automáticamente vía create_default_group al crear el
// equipo, acá es solo un preview, no tiene id real todavía), después cada
// grupo extra ya agregado, con botón de eliminar. El alta pasa por
// CreateGroupModal (botón debajo de la lista) — acá solo se agrega al
// array local `groups`, sin pegarle a ningún servicio.
export function GroupListEditor({ groups, onChange, onRemove }) {
  const [modalVisible, setModalVisible] = useState(false);

  const handleRemove = (groupId) => {
    onChange(groups.filter((g) => g.id !== groupId));
    onRemove?.(groupId);
  };

  return (
    <View nativeID="group-list-editor" testID="group-list-editor">
      <View nativeID="group-list-editor-list" testID="group-list-editor-list">
        <ListRow detail="Se crea con el equipo. Los corredores sin grupo elegido van acá." first idPrefix="group-list-editor-default-row" title="Grupo principal" />
        {groups.map((group) => (
          <ListRow
            actions={(
              <IconTooltip idPrefix={`group-list-editor-row-${group.id}-remove-button-tooltip`} label={`Quitar grupo ${group.name}`}>
                <IconButton
                  icon="trash-can-outline"
                  iconSize={18}
                  idPrefix={`group-list-editor-row-${group.id}-remove-button`}
                  label={`Quitar grupo ${group.name}`}
                  onPress={() => handleRemove(group.id)}
                  variant="danger"
                />
              </IconTooltip>
            )}
            detail={group.description}
            idPrefix={`group-list-editor-row-${group.id}`}
            key={group.id}
            title={group.name}
          />
        ))}
      </View>

      <Button className="my-3 self-start" icon="plus" idPrefix="group-list-editor-add-button" label="Agregar grupo" level="tonal" onPress={() => setModalVisible(true)} />

      <CreateGroupModal
        existingNames={groups.map((g) => g.name.toLowerCase())}
        onClose={() => setModalVisible(false)}
        onSubmit={async ({ name, description }) => {
          onChange([...groups, { id: `group-draft-${Date.now()}`, name, description }]);
          return { success: true };
        }}
        visible={modalVisible}
      />
    </View>
  );
}
