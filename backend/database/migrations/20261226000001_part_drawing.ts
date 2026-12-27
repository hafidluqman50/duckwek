import { DataTypes } from 'sequelize'
import type { Migration } from '../umzug'

export const up: Migration = async ({ context: queryInterface }) => {
  await queryInterface.addColumn('part_types', 'drawing', { type: DataTypes.TEXT, allowNull: false, defaultValue: '' })
}

export const down: Migration = async ({ context: queryInterface }) => {
  await queryInterface.removeColumn('part_types', 'drawing')
}
