import { importShapes, exportShapes } from '../utils/exportimport'
import { isEmpty } from 'lodash'
import { defaultPathThickness, shapeList } from '../utils/constants'
import { palette } from '../utils/color'
import { SidebarProps } from '../interfaces'
import Button from './ui/Button'
import {
  shapeIconRegistry,
  ClearAllIcon,
  DeleteSelectedIcon,
  SmoothIcon,
  ImportIcon,
  ExportIcon,
  ViewIn3DIcon,
  ViewIn2DIcon,
} from './ui/Icons'

export default function Sidebar({
  clearShapes,
  createShape,
  setShapeType,
  shapes,
  shapeType,
  toggleViewMode,
  is3DMode,
  pathThickness,
  setPathThickness,
  deleteSelected,
  hasSelection,
  selectedColor,
  setSelectedColor,
  smoothSelected,
  canSmooth,
}: Readonly<SidebarProps>) {
  const importFunc = (event: React.ChangeEvent<HTMLInputElement>) => {
    importShapes({ event, createShape, clearShapes })
  }

  const setThickness = (thickness: number) => {
    if (thickness < 1 || isNaN(thickness)) thickness = defaultPathThickness

    setPathThickness(thickness)
  }

  return (
    <div className='lg:w-1/4 mb-4 lg:mb-0'>
      {!is3DMode && (
        <div className='bg-white rounded-[10px] shadow-sm border border-[#E2DED4] p-5 mb-4'>
          <div
            className='text-[12px] font-bold text-[#8A8578] mb-3 uppercase tracking-[.06em]'
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Shapes
          </div>
          <ul className='space-y-1.5'>
            {shapeList.map(type => {
              const Icon = shapeIconRegistry[type]
              return (
                <li key={type}>
                  <Button
                    onClick={() => setShapeType(type)}
                    isActive={shapeType === type} // pass the active status
                  >
                    {Icon && <Icon className='w-[16px] h-[16px] mr-2 flex-shrink-0' />}
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Button>

                  {['line', 'arrow', 'path'].includes(type) && shapeType === type && (
                    <div className='w-full my-3 flex items-center justify-between'>
                      <span className='text-[#8A8578] text-xs'>Path thickness:</span>
                      <input
                        type='number'
                        value={pathThickness}
                        onChange={e => setThickness(Number(e.target.value))}
                        className='p-2 border border-[#E2DED4] rounded-md bg-white focus:outline-none focus:border-[#2F5D9F] w-32 text-[#2B2A28]'
                        placeholder='Path thickness'
                      />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {!is3DMode && (
        <div className='bg-white rounded-[10px] shadow-sm border border-[#E2DED4] p-5 mb-4'>
          <div
            className='text-[12px] font-bold text-[#8A8578] mb-3 uppercase tracking-[.06em]'
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Color
          </div>

          <div className='grid grid-cols-5 gap-2 mb-3'>
            {palette.map(color => (
              <button
                key={color}
                onClick={() => setSelectedColor(color)}
                className={`relative aspect-square w-full rounded-lg transition-all duration-100 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5D9F] focus-visible:ring-offset-1 ${
                  selectedColor === color ? 'ring-2 ring-[#2B2A28] ring-offset-2 ring-offset-white' : ''
                }`}
                style={{ backgroundColor: color }}
                title={color}
                aria-label={`Renk seç: ${color}`}
                aria-pressed={selectedColor === color}
              >
                {selectedColor === color && (
                  <svg
                    viewBox='0 0 24 24'
                    fill='none'
                    stroke='white'
                    strokeWidth={3}
                    className='absolute inset-0 m-auto w-4 h-4 drop-shadow'
                  >
                    <path d='M5 13l4 4L19 7' />
                  </svg>
                )}
              </button>
            ))}
          </div>

          <div className='flex items-center gap-2 pt-3 border-t border-[#E2DED4]'>
            <label
              className='relative flex items-center gap-2 cursor-pointer text-[12.5px] font-medium text-[#2B2A28] hover:text-[#2F5D9F] transition-colors'
              title='Özel renk seç'
            >
              <span
                className={`w-7 h-7 rounded-lg border border-[#E2DED4] ${
                  selectedColor && !palette.includes(selectedColor) ? 'ring-2 ring-[#2B2A28] ring-offset-2' : ''
                }`}
                style={{
                  background:
                    selectedColor && !palette.includes(selectedColor)
                      ? selectedColor
                      : 'conic-gradient(#f66 0deg, #fc6 60deg, #6d6 120deg, #6cc 180deg, #66f 240deg, #c6f 300deg, #f66 360deg)',
                }}
              />
              Özel
              <input
                type='color'
                value={selectedColor ?? '#2F5D9F'}
                onChange={e => setSelectedColor(e.target.value)}
                className='absolute inset-0 w-full h-full opacity-0 cursor-pointer'
              />
            </label>
            <button
              onClick={() => setSelectedColor(null)}
              className={`ml-auto text-[11.5px] font-semibold px-3 py-1.5 rounded-md border transition-colors ${
                selectedColor === null
                  ? 'bg-[#DCE7F5] text-[#2F5D9F] border-[#DCE7F5]'
                  : 'bg-[#F7F5F0] text-[#8A8578] border-[#E2DED4] hover:border-[#2F5D9F] hover:text-[#2F5D9F]'
              }`}
              aria-pressed={selectedColor === null}
            >
              🎲 Rastgele
            </button>
          </div>
        </div>
      )}
      {!is3DMode && (
        <div className='bg-white rounded-[10px] shadow-sm border border-[#E2DED4] p-5 mb-4'>
          <div
            className='text-[12px] font-bold text-[#8A8578] mb-3 uppercase tracking-[.06em]'
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Smart Tools
          </div>
          <Button
            onClick={smoothSelected}
            className={!canSmooth ? 'opacity-40 pointer-events-none' : ''}
          >
            <SmoothIcon className='w-[16px] h-[16px] mr-2 flex-shrink-0' />
            Smooth Selected
          </Button>
          <p className='text-[11px] text-[#8A8578] mt-2 leading-snug'>
            Path ile basılı tutup sürükleyerek serbest çizim yap, sonra seçip düzgünleştir — titrek çizgi akıcı
            eğriye dönüşür.
          </p>
        </div>
      )}
      <div className='bg-white rounded-[10px] shadow-sm border border-[#E2DED4] p-5'>
        <div
          className='text-[12px] font-bold text-[#8A8578] mb-3 uppercase tracking-[.06em]'
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
        >
          Actions
        </div>

        {!is3DMode && (
          <>
            <Button
              onClick={deleteSelected}
              className={!hasSelection ? 'opacity-40 pointer-events-none' : ''}
            >
              <DeleteSelectedIcon className='w-[16px] h-[16px] mr-2 flex-shrink-0' />
              Delete Selected
            </Button>

            <Button
              onClick={() => clearShapes()}
              className='mt-2'
            >
              <ClearAllIcon className='w-[16px] h-[16px] mr-2 flex-shrink-0' />
              Clear All
            </Button>

            {!isEmpty(shapes) && (
              <Button
                onClick={() => exportShapes(shapes)}
                className='mt-2'
              >
                <ExportIcon className='w-[16px] h-[16px] mr-2 flex-shrink-0' />
                Export Shapes
              </Button>
            )}

            <input
              type='file'
              id='files'
              className='hidden'
              onChange={importFunc}
              accept='.json'
            />
            <label
              htmlFor='files'
              className='flex items-center w-full space-x-2 text-[#2B2A28] p-3 rounded-md transition-all duration-150 hover:bg-[#DCE7F5] cursor-pointer focus:outline-none mt-2'
            >
              <ImportIcon className='w-[16px] h-[16px] mr-2 flex-shrink-0' />
              Import Shapes
            </label>
          </>
        )}

        <Button
          onClick={toggleViewMode}
          className='mt-2'
        >
          {is3DMode ? (
            <ViewIn2DIcon className='w-[16px] h-[16px] mr-2 flex-shrink-0' />
          ) : (
            <ViewIn3DIcon className='w-[16px] h-[16px] mr-2 flex-shrink-0' />
          )}
          {is3DMode ? 'Switch to 2D' : 'View in 3D'}
        </Button>
      </div>
    </div>
  )
}