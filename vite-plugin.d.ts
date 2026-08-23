import { Plugin } from 'vite'

export interface PetiteVuePrecompileOptions {
  compress?: boolean
}

export default function precompilePetiteVue(
  options?: PetiteVuePrecompileOptions
): Plugin
