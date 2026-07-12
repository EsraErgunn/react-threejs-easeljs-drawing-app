import { importShapes, exportShapes } from '../utils/exportimport'
import { isEmpty } from 'lodash'
import { defaultPathThickness, shapeList } from '../utils/constants'
import { SidebarProps } from '../interfaces'
import Button from './ui/Button'
import { shapeIconRegistry, ClearAllIcon, ImportIcon, ExportIcon, ViewIn3DIcon, ViewIn2DIcon } from './ui/Icons'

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

                  {['line', 'path'].includes(type) && shapeType === type && (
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
      <div className='bg-white rounded-[10px] shadow-sm border border-[#E2DED4] p-5'>
        <div
          className='text-[12px] font-bold text-[#8A8578] mb-3 uppercase tracking-[.06em]'
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
        >
          Actions
        </div>

        {!is3DMode && (
          <>
            <Button onClick={clearShapes}>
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