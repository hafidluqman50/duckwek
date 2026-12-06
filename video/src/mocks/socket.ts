const fake = { emit: () => {}, on: () => {}, off: () => {}, connected: true }
export const getSocket = () => fake
export const authSocket = () => {}
export const watchRoom = () => () => {}
