import ts from 'eslint-config-next/typescript'
export default [...ts,{ignores:['**/.next/**','**/node_modules/**','**/next-env.d.ts']},{rules:{'@typescript-eslint/no-unused-vars':['warn',{argsIgnorePattern:'^_',varsIgnorePattern:'^_'}]}}]
